import axios from 'axios'

const PLEX_IP   = import.meta.env.VITE_PLEX_IP   || '192.168.60.250'
const PLEX_PORT = import.meta.env.VITE_PLEX_PORT  || '32400'
const PLEX_TOKEN = import.meta.env.VITE_PLEX_TOKEN

const PLEX_SERVER = `http://${PLEX_IP}:${PLEX_PORT}`

const plexClient = axios.create({
  baseURL: PLEX_SERVER,
  headers: {
    'Accept': 'application/json',
    'X-Plex-Client-Identifier': 'PlexPlaylistCreator',
    ...(PLEX_TOKEN ? { 'X-Plex-Token': PLEX_TOKEN } : {}),
  },
})

export const plexService = {

  // ── Server ────────────────────────────────────────────────────────────────

  async getServerInfo() {
    const response = await plexClient.get('/')
    return response.data
  },

  async getSessions() {
    try {
      const response = await plexClient.get('/sessions')
      return response.data.MediaContainer?.Metadata || []
    } catch { return [] }
  },

  async getRecentlyAdded(limit = 20) {
    try {
      const response = await plexClient.get('/library/recentlyAdded', { params: { limit } })
      return response.data.MediaContainer?.Metadata || []
    } catch { return [] }
  },

  async getLibraries() {
    try {
      const response = await plexClient.get('/library/sections')
      return response.data.MediaContainer?.Directory || []
    } catch { return [] }
  },

  async getLibraryItems(sectionKey, limit = 50) {
    try {
      const response = await plexClient.get(`/library/sections/${sectionKey}/all`, { params: { limit } })
      return response.data.MediaContainer?.Metadata || []
    } catch { return [] }
  },

  // Get storage usage per library by summing Media.Part.size
  async getLibraryStorageStats() {
    const libraries = await this.getLibraries()
    const results   = []

    for (const lib of libraries) {
      try {
        // /allLeaves returns the leaf items for every library type:
        //   movie   → movies      (have Media.Part.size)
        //   show    → episodes    (have Media.Part.size)
        //   artist  → tracks      (have Media.Part.size)
        //   photo   → photos/clips (have Media.Part.size)
        const response = await plexClient.get(`/library/sections/${lib.key}/allLeaves`)
        const items    = response.data.MediaContainer?.Metadata || []
        const count    = response.data.MediaContainer?.size    || items.length

        let totalBytes = 0
        for (const item of items) {
          for (const media of (item.Media || [])) {
            for (const part of (media.Part || [])) {
              totalBytes += part.size || 0
            }
          }
        }

        results.push({
          key:   lib.key,
          title: lib.title,
          type:  lib.type,
          count,
          bytes: totalBytes,
        })
      } catch (err) {
        console.warn(`Storage error for "${lib.title}":`, err)
        results.push({ key: lib.key, title: lib.title, type: lib.type, count: 0, bytes: 0, error: true })
      }
    }

    return results
  },

  // ── Search ────────────────────────────────────────────────────────────────

  async searchByTitle(title) {
    try {
      const response = await plexClient.get('/search', { params: { query: title } })
      return response.data.MediaContainer.Metadata || []
    } catch {
      return []
    }
  },

  // ── Title parser ──────────────────────────────────────────────────────────
  // Supports:
  //   "Movie Title"
  //   "Show Title (season X)"
  //   "Show Title (season X, eps Y-Z)"
  //   "Show Title (season X, episode Y-Z)"
  //   "Show Title SXX"
  //   "Show Title SXXEYY"
  //   "Show Title SXXEYY-EZZ"

  parseTitleWithEpisodes(entry) {
    const patterns = [
      /^(.+?)\s*\(\s*season\s+(\d+)\s*\)$/i,
      /^(.+?)\s*\(\s*season\s+(\d+)\s*,\s*eps?\s+(\d+)(?:-(\d+))?\s*\)$/i,
      /^(.+?)\s*\(\s*season\s+(\d+)\s*,\s*episodes?\s+(\d+)(?:-(\d+))?\s*\)$/i,
      /^(.+?)\s+S(\d+)E(\d+)(?:-E?(\d+))?$/i,
      /^(.+?)\s+S(\d+)$/i,
      /^(.+?)$/,
    ]

    for (const pattern of patterns) {
      const match = entry.match(pattern)
      if (match) {
        const title        = match[1].trim()
        const season       = match[2] ? parseInt(match[2], 10) : null
        const episodeStart = match[3] ? parseInt(match[3], 10) : null
        const episodeEnd   = match[4] ? parseInt(match[4], 10) : null

        return {
          originalEntry: entry,
          title,
          season,
          episodes: episodeStart ? { start: episodeStart, end: episodeEnd || episodeStart } : null,
          isWholeSeason: !!season && !episodeStart,
        }
      }
    }

    return { originalEntry: entry, title: entry, season: null, episodes: null, isWholeSeason: false }
  },

  // ── Match scoring (prefers originalTitle over translated title) ───────────

  _scoreItem(item, searchTitle) {
    const orig  = (item.originalTitle || '').toLowerCase()
    const local = (item.title || '').toLowerCase()

    if (orig  && orig  === searchTitle)         return 100
    if (local === searchTitle)                  return 90
    if (orig  && orig.includes(searchTitle))    return 70
    if (orig  && searchTitle.includes(orig))    return 65
    if (local.includes(searchTitle))            return 50
    if (searchTitle.includes(local))            return 45
    return 0
  },

  // ── Resolve a single entry to Plex items ──────────────────────────────────

  async _resolveEntry(parsed) {
    const searchResults = await this.searchByTitle(parsed.title)
    const needle = parsed.title.toLowerCase()

    let bestMatch = null
    let bestScore = 0

    // First pass: prefer 'show' type when season is specified
    for (const item of searchResults) {
      if (parsed.season && item.type !== 'show') continue
      const score = this._scoreItem(item, needle)
      if (score > bestScore || (score === bestScore && item.type === 'show' && bestMatch?.type !== 'show')) {
        bestMatch = item
        bestScore = score
      }
    }

    // Fallback: any type
    if (!bestMatch) {
      for (const item of searchResults) {
        const score = this._scoreItem(item, needle)
        if (score > bestScore) { bestMatch = item; bestScore = score }
      }
    }

    // Resolve episodes if needed
    let episodes = null
    if (bestMatch && parsed.season) {
      episodes = parsed.isWholeSeason
        ? await this.findWholeSeason(bestMatch.ratingKey, parsed.season)
        : await this.findSpecificEpisodes(bestMatch.ratingKey, parsed.season, parsed.episodes)
    }

    return { bestMatch, episodes, allResults: searchResults }
  },

  // ── Season / episode fetchers ─────────────────────────────────────────────

  async _getSeasonChildren(showRatingKey, seasonNum) {
    const res      = await plexClient.get(`/library/metadata/${showRatingKey}/children`)
    const seasons  = res.data.MediaContainer.Metadata || []
    const season   = seasons.find(s => parseInt(s.index, 10) === seasonNum)
    if (!season) return []
    const epRes    = await plexClient.get(`/library/metadata/${season.ratingKey}/children`)
    return epRes.data.MediaContainer.Metadata || []
  },

  async findWholeSeason(showRatingKey, seasonNum) {
    try {
      const episodes = await this._getSeasonChildren(showRatingKey, seasonNum)
      return { season: seasonNum, episodes, episodeNums: episodes.map(e => parseInt(e.index, 10)) }
    } catch (err) {
      console.warn('Error finding whole season:', err)
      return null
    }
  },

  async findSpecificEpisodes(showRatingKey, seasonNum, range) {
    try {
      const all = await this._getSeasonChildren(showRatingKey, seasonNum)
      const eps = all.filter(e => {
        const n = parseInt(e.index, 10)
        return !isNaN(n) && n >= range.start && n <= range.end
      })
      return { season: seasonNum, episodes: eps, episodeNums: eps.map(e => parseInt(e.index, 10)) }
    } catch (err) {
      console.warn('Error finding specific episodes:', err)
      return null
    }
  },

  // ── Main: resolve a list of title strings ────────────────────────────────

  async findItemsFromList(titleList) {
    const results = []

    for (const entry of titleList) {
      const trimmed = entry.trim()
      if (!trimmed) continue

      const parsed = this.parseTitleWithEpisodes(trimmed)

      try {
        const { bestMatch, episodes, allResults } = await this._resolveEntry(parsed)
        results.push({
          searchTitle: trimmed,
          searchParsed: parsed,
          found: !!bestMatch,
          item: bestMatch,
          episodes,
          allResults,
        })
      } catch (err) {
        console.warn(`Error searching for "${trimmed}":`, err)
        results.push({
          searchTitle: trimmed,
          searchParsed: parsed,
          found: false,
          item: null,
          episodes: null,
          allResults: [],
          error: err.message,
        })
      }
    }

    return results
  },

  // ── Playlist creation ─────────────────────────────────────────────────────

  async createPlaylist(title, items = []) {
    if (items.length === 0) throw new Error('No items to add to playlist')

    const serverInfo  = await this.getServerInfo()
    const machineId   = serverInfo.MediaContainer?.machineIdentifier
    if (!machineId) throw new Error('Could not retrieve machine identifier from Plex server')

    const buildUri = (ratingKey) =>
      `server://${machineId}/com.plexapp.plugins.library/library/metadata/${ratingKey}`

    // Plex requires at least one item URI on playlist creation
    const createRes = await plexClient.post('/playlists', null, {
      params: { title, type: 'video', smart: 0, uri: buildUri(items[0].ratingKey) },
    })

    const playlistId = createRes.data.MediaContainer.Metadata?.[0]?.ratingKey
    if (!playlistId) throw new Error('Playlist was created but its ID could not be retrieved')

    // Append remaining items in order
    for (let i = 1; i < items.length; i++) {
      await plexClient.put(`/playlists/${playlistId}/items`, null, {
        params: { uri: buildUri(items[i].ratingKey) },
      })
    }

    return { playlistId, title, itemCount: items.length }
  },
}