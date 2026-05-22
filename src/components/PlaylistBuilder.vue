<script setup>
import { ref, computed } from 'vue'
import { plexService } from '../services/plexService'

const playlistTitle = ref('')
const textInput = ref('')
const searchResults = ref([])
const isSearching = ref(false)
const isCreating = ref(false)
const createdPlaylist = ref(null)
const error = ref(null)

const titleList = computed(() => {
  return textInput.value
    .split('\n')
    .map(line => line.trim())
    .filter(line => line.length > 0)
})

const foundItems = computed(() => {
  return searchResults.value.filter(r => r.found)
})

const notFoundItems = computed(() => {
  return searchResults.value.filter(r => !r.found)
})

const foundCount = computed(() => foundItems.value.length)
const notFoundCount = computed(() => notFoundItems.value.length)
const totalCount = computed(() => searchResults.value.length)

const handleSearch = async () => {
  if (titleList.value.length === 0) {
    error.value = 'Please enter at least one title'
    return
  }

  isSearching.value = true
  error.value = null

  try {
    searchResults.value = await plexService.findItemsFromList(titleList.value)
  } catch (err) {
    error.value = err.message || 'Error searching for items'
    console.error('Search error:', err)
  } finally {
    isSearching.value = false
  }
}

const handleCreatePlaylist = async () => {
  if (foundItems.value.length === 0) {
    error.value = 'No items found to add to playlist'
    return
  }

  if (!playlistTitle.value.trim()) {
    error.value = 'Please enter a playlist name'
    return
  }

  isCreating.value = true
  error.value = null
  createdPlaylist.value = null

  try {
    // Prepare items for playlist, using episodes if available
    const itemsToAdd = foundItems.value.map(result => {
      if (result.episodes && result.episodes.episodes.length > 0) {
        // If specific episodes were found, use those
        return result.episodes.episodes
      }
      // Otherwise use the whole item
      return result.item
    }).flat()

    // Create playlist with found items
    const result = await plexService.createPlaylist(
      playlistTitle.value,
      itemsToAdd
    )
    createdPlaylist.value = result
  } catch (err) {
    error.value = err.message || 'Error creating playlist'
    console.error('Creation error:', err)
  } finally {
    isCreating.value = false
  }
}

const clearAll = () => {
  textInput.value = ''
  searchResults.value = []
  playlistTitle.value = ''
  error.value = null
  createdPlaylist.value = null
}

const getItemTypeBadge = (item) => {
  if (!item) return '?'
  const type = item.type
  const icons = {
    'movie': '🎬',
    'show': '📺',
    'episode': '🎞️',
  }
  return icons[type] || '📦'
}

const copyNotFoundToClipboard = () => {
  const notFoundTitles = notFoundItems.value
    .map(r => r.searchTitle)
    .join('\n')
  navigator.clipboard.writeText(notFoundTitles)
  alert('Copied not found items to clipboard')
}
</script>

<template>
  <div class="playlist-builder">
    <div class="builder-header">
      <h2>Build Playlist</h2>
      <p>Paste a list of titles (one per line). Supports movies, whole seasons, and specific episode ranges.</p>
    </div>

    <!-- Info Boxes -->
    <div v-if="createdPlaylist" class="success-box">
      <p class="success-title">✅ Playlist Created!</p>
      <p>Playlist: <strong>{{ createdPlaylist.title }}</strong></p>
      <p>Added {{ createdPlaylist.itemCount }} items to your Plex library</p>
      <button @click="clearAll" class="btn-primary">Create Another Playlist</button>
    </div>

    <div v-if="error" class="error-box">
      <p>⚠️ {{ error }}</p>
    </div>

    <!-- Main Form -->
    <div v-if="!createdPlaylist" class="builder-form">
      <!-- Playlist Name -->
      <div class="form-group">
        <label for="playlist-name">Playlist Name:</label>
        <input
          id="playlist-name"
          v-model="playlistTitle"
          type="text"
          placeholder="e.g., My Marvel Watch Order, Best Action Movies…"
          :disabled="isSearching || isCreating"
        />
      </div>

      <!-- Text Area for Titles -->
      <div class="form-group">
        <label for="title-input">
          Paste titles (one per line):
          <span class="title-count">{{ titleList.length }} titles</span>
        </label>
        <textarea
          id="title-input"
          v-model="textInput"
          placeholder="The Dark Knight&#10;Inception&#10;Interstellar&#10;Breaking Bad (season 1)&#10;Breaking Bad (season 2, eps 1-6)&#10;..."
          rows="10"
          :disabled="isSearching || isCreating"
        ></textarea>
        <div class="textarea-hint">
          Paste movie/series titles, one per line. For TV series: "Title" (whole series), "Title (season X)" (whole season), or "Title (season X, eps Y-Z)" (specific episodes)
        </div>
      </div>

      <!-- Action Buttons -->
      <div class="button-group">
        <button
          @click="handleSearch"
          :disabled="titleList.length === 0 || isSearching || totalCount > 0"
          class="btn-primary"
        >
          <span v-if="isSearching">🔍 Searching...</span>
          <span v-else>🔍 Search Library</span>
        </button>
        <button
          v-if="searchResults.length > 0"
          @click="clearAll"
          :disabled="isCreating"
          class="btn-secondary"
        >
          Clear
        </button>
      </div>
    </div>

    <!-- Search Results -->
    <div v-if="searchResults.length > 0 && !createdPlaylist" class="results-section">
      <div class="results-summary">
        <div class="summary-item found">
          <span class="label">✅ Found:</span>
          <span class="count">{{ foundCount }}/{{ totalCount }}</span>
        </div>
        <div v-if="notFoundCount > 0" class="summary-item not-found">
          <span class="label">❌ Not Found:</span>
          <span class="count">{{ notFoundCount }}/{{ totalCount }}</span>
        </div>
      </div>

      <!-- Found Items -->
      <div class="items-section">
        <h3>✅ Found Items ({{ foundCount }})</h3>
        <div v-if="foundCount === 0" class="empty-message">
          No items found in your library. Please check the titles.
        </div>
        <div v-else class="items-list">
          <div v-for="(result, index) in foundItems" :key="result.searchTitle" class="item-row found-item">
            <div class="item-number">{{ index + 1 }}</div>
            <div class="item-badge">{{ getItemTypeBadge(result.item) }}</div>
            <div class="item-info">
              <div class="searched-title">{{ result.searchTitle }}</div>
              <div class="actual-title">
                Found as: <strong>{{ result.item.originalTitle || result.item.title }}</strong>
                <span v-if="result.item.originalTitle && result.item.originalTitle !== result.item.title" class="translated-title">
                  ({{ result.item.title }})
                </span>
              </div>
              <div v-if="result.searchParsed.season" class="episode-info">
                Season {{ result.searchParsed.season }}
                <span v-if="result.searchParsed.isWholeSeason">
                  (All Episodes)
                </span>
                <span v-else-if="result.searchParsed.episodes">
                  Episodes {{ result.searchParsed.episodes.start }}<span v-if="result.searchParsed.episodes.end !== result.searchParsed.episodes.start">-{{ result.searchParsed.episodes.end }}</span>
                </span>
                <span v-if="result.episodes" class="episode-status">
                  (✅ {{ result.episodes.episodeNums?.length ?? 0 }} episodes found)
                </span>
                <span v-else-if="result.searchParsed.season" class="episode-status error">
                  (❌ Episodes not found)
                </span>
              </div>
            </div>
            <div class="item-year">{{ result.item.year }}</div>
          </div>
        </div>
      </div>

      <!-- Not Found Items -->
      <div v-if="notFoundCount > 0" class="items-section">
        <h3>❌ Not Found Items ({{ notFoundCount }})</h3>
        <div v-if="notFoundCount > 0" class="not-found-actions">
          <button @click="copyNotFoundToClipboard" class="btn-small">
            📋 Copy Not Found Items
          </button>
        </div>
        <div class="items-list">
          <div v-for="result in notFoundItems" :key="result.searchTitle" class="item-row not-found-item">
            <div class="item-badge">❌</div>
            <div class="item-info">
              <div class="searched-title">{{ result.searchTitle }}</div>
              <div class="error-message" v-if="result.allResults.length > 0">
                Did you mean: {{ result.allResults.slice(0, 2).map(r => r.title).join(', ') }}?
              </div>
              <div class="error-message" v-else>
                Not found in your library
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Create Playlist Button -->
      <div v-if="foundCount > 0" class="create-section">
        <button
          @click="handleCreatePlaylist"
          :disabled="isCreating"
          class="btn-create"
        >
          <span v-if="isCreating">⏳ Creating Playlist...</span>
          <span v-else>✨ Create Playlist with {{ foundCount }} Items</span>
        </button>
      </div>
    </div>

    <!-- Empty State -->
    <div v-if="textInput.length === 0 && searchResults.length === 0 && !createdPlaylist" class="empty-state">
      <p>👇 Paste a list of Marvel titles above to get started</p>
      <p class="hint">Example titles:</p>
      <ul class="example-list">
        <li>The Dark Knight</li>
        <li>Inception</li>
        <li>Breaking Bad (season 1)</li>
        <li>Breaking Bad (season 2, eps 1-6)</li>
        <li>Game of Thrones (season 1, eps 1-3)</li>
        <li>Chernobyl (season 1)</li>
      </ul>
    </div>
  </div>
</template>

<style scoped>
.playlist-builder {
  background: white;
  border-radius: 12px;
  padding: 2rem;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  margin-bottom: 2rem;
}

.builder-header {
  margin-bottom: 2rem;
  padding-bottom: 1.5rem;
  border-bottom: 2px solid #f0f0f0;
}

.builder-header h2 {
  margin: 0 0 0.5rem;
  color: #333;
  font-size: 1.8rem;
}

.builder-header p {
  margin: 0;
  color: #666;
  font-size: 0.95rem;
}

.success-box,
.error-box {
  padding: 1.5rem;
  border-radius: 8px;
  margin-bottom: 1.5rem;
  text-align: center;
}

.success-box {
  background: #e8f5e9;
  border: 2px solid #4caf50;
  color: #1b5e20;
}

.success-box .success-title {
  margin: 0 0 0.5rem;
  font-size: 1.2rem;
  font-weight: 700;
}

.success-box p {
  margin: 0.25rem 0;
}

.error-box {
  background: #ffe0e0;
  border: 2px solid #d32f2f;
  color: #b71c1c;
}

.error-box p {
  margin: 0;
  font-size: 1rem;
}

.builder-form {
  margin-bottom: 2rem;
}

.form-group {
  margin-bottom: 1.5rem;
}

label {
  display: block;
  margin-bottom: 0.5rem;
  font-weight: 600;
  color: #333;
  font-size: 0.95rem;
}

.title-count {
  background: #f5f5f5;
  padding: 0.25rem 0.75rem;
  border-radius: 20px;
  font-size: 0.85rem;
  font-weight: normal;
  margin-left: 0.5rem;
}

input[type="text"],
textarea {
  width: 100%;
  padding: 0.75rem;
  border: 2px solid #ddd;
  border-radius: 6px;
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
  font-size: 0.95rem;
  transition: border-color 0.3s ease;
}

input[type="text"]:focus,
textarea:focus {
  outline: none;
  border-color: #667eea;
  box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
}

input[type="text"]:disabled,
textarea:disabled {
  background: #f9f9f9;
  opacity: 0.6;
  cursor: not-allowed;
}

textarea {
  font-family: 'Courier New', monospace;
  resize: vertical;
  line-height: 1.6;
}

.textarea-hint {
  margin-top: 0.5rem;
  font-size: 0.85rem;
  color: #999;
  font-style: italic;
}

.button-group {
  display: flex;
  gap: 1rem;
  flex-wrap: wrap;
}

.btn-primary,
.btn-secondary,
.btn-create,
.btn-small {
  padding: 0.75rem 1.5rem;
  border: none;
  border-radius: 6px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  font-size: 0.95rem;
}

.btn-primary {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.btn-primary:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
}

.btn-primary:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-secondary {
  background: white;
  color: #667eea;
  border: 2px solid #667eea;
}

.btn-secondary:hover:not(:disabled) {
  background: #f5f5f5;
}

.btn-secondary:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-create {
  width: 100%;
  background: linear-gradient(135deg, #4caf50 0%, #45a049 100%);
  color: white;
  padding: 1rem;
  font-size: 1rem;
  margin-top: 1rem;
}

.btn-create:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 6px 16px rgba(76, 175, 80, 0.4);
}

.btn-create:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-small {
  background: white;
  color: #667eea;
  border: 1px solid #ddd;
  padding: 0.5rem 1rem;
  font-size: 0.85rem;
}

.btn-small:hover:not(:disabled) {
  background: #f5f5f5;
  border-color: #667eea;
}

.results-section {
  margin-top: 2rem;
}

.results-summary {
  display: flex;
  gap: 2rem;
  margin-bottom: 1.5rem;
  padding: 1rem;
  background: #f9f9f9;
  border-radius: 6px;
}

.summary-item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-weight: 600;
}

.summary-item.found {
  color: #4caf50;
}

.summary-item.not-found {
  color: #d32f2f;
}

.summary-item .count {
  background: white;
  padding: 0.25rem 0.75rem;
  border-radius: 4px;
  font-size: 1.1rem;
}

.items-section {
  margin-bottom: 2rem;
}

.items-section h3 {
  margin: 0 0 1rem;
  color: #333;
  font-size: 1.1rem;
}

.empty-message {
  padding: 1.5rem;
  text-align: center;
  background: #f9f9f9;
  border-radius: 6px;
  color: #999;
}

.items-list {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.item-row {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 1rem;
  border-radius: 6px;
  border: 1px solid #eee;
  transition: all 0.3s ease;
}

.item-row.found-item {
  background: #f0f9ff;
  border-color: #4caf50;
}

.item-row.found-item:hover {
  background: #e8f5e9;
  box-shadow: 0 2px 8px rgba(76, 175, 80, 0.2);
}

.item-row.not-found-item {
  background: #fff5f5;
  border-color: #d32f2f;
  opacity: 0.8;
}

.item-number {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  background: #667eea;
  color: white;
  border-radius: 4px;
  font-weight: 600;
  font-size: 0.9rem;
}

.item-badge {
  font-size: 1.3rem;
  min-width: 30px;
  text-align: center;
}

.item-info {
  flex: 1;
}

.searched-title {
  font-weight: 600;
  color: #333;
  margin-bottom: 0.25rem;
}

.actual-title {
  font-size: 0.85rem;
  color: #666;
}

.translated-title {
  font-size: 0.8rem;
  color: #aaa;
  font-style: italic;
  margin-left: 0.25rem;
}

.episode-info {
  font-size: 0.8rem;
  color: #667eea;
  font-weight: 600;
  margin-top: 0.25rem;
  padding: 0.25rem 0.5rem;
  background: rgba(102, 126, 234, 0.1);
  border-radius: 3px;
  display: inline-block;
}

.episode-status {
  margin-left: 0.5rem;
  font-size: 0.75rem;
}

.episode-status.error {
  color: #d32f2f;
}

.error-message {
  font-size: 0.85rem;
  color: #d32f2f;
  margin-top: 0.25rem;
}

.item-year {
  font-weight: 600;
  color: #999;
  min-width: 50px;
  text-align: right;
}

.not-found-actions {
  margin-bottom: 1rem;
  display: flex;
  gap: 0.5rem;
}

.create-section {
  margin-top: 2rem;
  padding-top: 1.5rem;
  border-top: 2px solid #f0f0f0;
}

.empty-state {
  padding: 3rem 2rem;
  text-align: center;
  color: #999;
}

.empty-state p {
  margin: 0.5rem 0;
  font-size: 1rem;
}

.hint {
  font-size: 0.9rem !important;
  margin-top: 1rem !important;
  margin-bottom: 0.5rem !important;
}

.example-list {
  text-align: left;
  display: inline-block;
  list-style: none;
  padding: 0;
  margin: 0.5rem 0;
  font-size: 0.9rem;
}

.example-list li {
  padding: 0.25rem 0;
  color: #667eea;
}

.example-list li:before {
  content: '▸ ';
  margin-right: 0.5rem;
}

@media (max-width: 768px) {
  .playlist-builder {
    padding: 1.5rem;
  }

  .results-summary {
    flex-direction: column;
    gap: 0.75rem;
  }

  .item-row {
    flex-direction: column;
    align-items: flex-start;
  }

  .item-year {
    text-align: left;
  }

  input[type="text"],
  textarea {
    font-size: 16px; /* Prevents zoom on iOS */
  }
}
</style>
