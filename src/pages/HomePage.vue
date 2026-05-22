<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { plexService } from '../services/plexService'

const serverInfo    = ref(null)
const sessions      = ref([])
const recentlyAdded = ref([])
const storageStats  = ref([])
const loading       = ref(true)
const loadingStorage= ref(false)
const error         = ref(null)

const plexBase = `http://${import.meta.env.VITE_PLEX_IP || '192.168.60.250'}:${import.meta.env.VITE_PLEX_PORT || '32400'}`

let sessionTimer = null

const load = async () => {
  try {
    loading.value = true
    error.value   = null
    const [info, sess, recent] = await Promise.all([
      plexService.getServerInfo(),
      plexService.getSessions(),
      plexService.getRecentlyAdded(12),
    ])
    serverInfo.value    = info.MediaContainer
    sessions.value      = sess
    recentlyAdded.value = recent
  } catch (e) {
    error.value = e.message || 'Failed to connect to Plex server'
  } finally {
    loading.value = false
  }

  // Load storage separately (can be slow for large libraries)
  loadStorage()
}

const loadStorage = async () => {
  loadingStorage.value = true
  try {
    storageStats.value = await plexService.getLibraryStorageStats()
  } catch (e) {
    console.warn('Storage load error:', e)
  } finally {
    loadingStorage.value = false
  }
}

const refreshSessions = async () => {
  sessions.value = await plexService.getSessions()
}

onMounted(() => {
  load()
  sessionTimer = setInterval(refreshSessions, 5000)
})
onUnmounted(() => clearInterval(sessionTimer))

// ── Helpers ───────────────────────────────────────────────────────────────

const totalStorageBytes = computed(() =>
  storageStats.value.reduce((sum, s) => sum + s.bytes, 0)
)

const formatBytes = (bytes) => {
  if (bytes === 0) return '0 B'
  if (bytes < 1024 ** 2)  return (bytes / 1024).toFixed(1) + ' KB'
  if (bytes < 1024 ** 3)  return (bytes / 1024 ** 2).toFixed(2) + ' MB'
  if (bytes < 1024 ** 4)  return (bytes / 1024 ** 3).toFixed(2) + ' GB'
  return (bytes / 1024 ** 4).toFixed(2) + ' TB'
}

const storagePercent = (bytes) =>
  totalStorageBytes.value ? Math.round((bytes / totalStorageBytes.value) * 100) : 0

const libIcon  = (t) => ({ movie:'🎬', show:'📺', artist:'🎵', album:'💿', photo:'📷' }[t] || '📦')
const libColor = (t) => ({
  movie:  '#e5a00d',
  show:   '#667eea',
  artist: '#48bb78',
  album:  '#ed64a6',
  photo:  '#ed8936',
}[t] || '#aaa')

const formatDuration = (ms) => {
  if (!ms) return ''
  const total = Math.floor(ms / 1000)
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  return h > 0
    ? `${h}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`
    : `${m}:${String(s).padStart(2,'0')}`
}

const progress  = (offset, duration) => duration ? Math.round((offset / duration) * 100) : 0
const typeIcon  = (t) => ({ movie:'🎬', show:'📺', episode:'📺', track:'🎵', photo:'📷' }[t] || '📦')
const stateIcon = (s) => ({ playing:'▶️', paused:'⏸️', buffering:'⏳' }[s] || '⏹️')
</script>

<template>
  <div class="home-page">

    <div v-if="loading" class="loading-screen">
      <div class="spinner"></div>
      <p>Connecting to Plex…</p>
    </div>

    <div v-else-if="error" class="error-card">
      <p class="error-title">⚠️ Cannot connect to Plex server</p>
      <p class="error-msg">{{ error }}</p>
      <button @click="load" class="btn">Retry</button>
    </div>

    <template v-else>

      <!-- Server Info -->
      <section class="section">
        <h2 class="section-title">🖥️ Server Info</h2>
        <div class="info-grid">
          <div class="info-card">
            <span class="info-label">Server Name</span>
            <span class="info-value">{{ serverInfo?.friendlyName || serverInfo?.name || '—' }}</span>
          </div>
          <div class="info-card">
            <span class="info-label">Version</span>
            <span class="info-value">{{ serverInfo?.version || '—' }}</span>
          </div>
          <div class="info-card">
            <span class="info-label">Platform</span>
            <span class="info-value">{{ serverInfo?.platform }} {{ serverInfo?.platformVersion }}</span>
          </div>
          <div class="info-card">
            <span class="info-label">Machine ID</span>
            <span class="info-value mono">{{ serverInfo?.machineIdentifier?.slice(0, 12) }}…</span>
          </div>
        </div>
      </section>

      <!-- Storage Info -->
      <section class="section">
        <h2 class="section-title">
          💾 Storage Usage
          <span v-if="!loadingStorage && totalStorageBytes > 0" class="total-size">
            Total: {{ formatBytes(totalStorageBytes) }}
          </span>
        </h2>

        <div v-if="loadingStorage" class="storage-loading">
          <div class="mini-spinner"></div>
          <span>Calculating storage… (may take a moment for large libraries)</span>
        </div>

        <div v-else-if="storageStats.length === 0" class="empty-state">No library data</div>

        <div v-else class="storage-list">
          <div v-for="lib in storageStats" :key="lib.key" class="storage-row">
            <div class="storage-label">
              <span class="storage-icon">{{ libIcon(lib.type) }}</span>
              <div class="storage-name-wrap">
                <span class="storage-name">{{ lib.title }}</span>
                <span class="storage-count">{{ lib.count.toLocaleString() }} items</span>
              </div>
            </div>
            <div class="storage-bar-wrap">
              <div class="storage-bar">
                <div
                  class="storage-bar-fill"
                  :style="{ width: storagePercent(lib.bytes) + '%', background: libColor(lib.type) }"
                ></div>
              </div>
              <span class="storage-pct">{{ storagePercent(lib.bytes) }}%</span>
            </div>
            <span class="storage-size">
              <span v-if="lib.error" class="storage-error">Error</span>
              <span v-else>{{ formatBytes(lib.bytes) }}</span>
            </span>
          </div>
        </div>
      </section>

      <!-- Now Playing -->
      <section class="section">
        <h2 class="section-title">
          ▶️ Now Playing
          <span class="badge" v-if="sessions.length">{{ sessions.length }}</span>
        </h2>

        <div v-if="sessions.length === 0" class="empty-state">
          Nothing is playing right now
        </div>

        <div v-else class="sessions-list">
          <div v-for="s in sessions" :key="s.sessionKey" class="session-card">
            <div class="session-poster">
              <img v-if="s.thumb" :src="`${plexBase}${s.thumb}?X-Plex-Token=${$env?.VITE_PLEX_TOKEN}`" :alt="s.title"
                   onerror="this.style.display='none'" />
              <div class="session-type-icon">{{ typeIcon(s.type) }}</div>
            </div>
            <div class="session-info">
              <div class="session-header">
                <span class="state-icon">{{ stateIcon(s.Player?.state) }}</span>
                <span class="session-title">{{ s.title }}</span>
                <span class="session-state">{{ s.Player?.state }}</span>
              </div>
              <p v-if="s.grandparentTitle" class="session-meta">{{ s.grandparentTitle }} · S{{ s.parentIndex }}E{{ s.index }}</p>
              <p class="session-meta">👤 {{ s.User?.title || 'Unknown' }} · 📱 {{ s.Player?.device || 'Unknown' }}</p>
              <div class="progress-row">
                <div class="progress-bar">
                  <div class="progress-fill" :style="{ width: progress(s.viewOffset, s.duration) + '%' }"></div>
                </div>
                <span class="progress-time">{{ formatDuration(s.viewOffset) }} / {{ formatDuration(s.duration) }}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Recently Added -->
      <section class="section">
        <h2 class="section-title">✨ Recently Added</h2>
        <div v-if="recentlyAdded.length === 0" class="empty-state">No recently added content</div>
        <div v-else class="poster-grid">
          <div v-for="item in recentlyAdded" :key="item.key" class="poster-card">
            <div class="poster-img">
              <img v-if="item.thumb" :src="`${plexBase}${item.thumb}`" :alt="item.title"
                   onerror="this.parentElement.classList.add('no-img')" />
              <span class="poster-type">{{ typeIcon(item.type) }}</span>
            </div>
            <div class="poster-info">
              <p class="poster-title">{{ item.title }}</p>
              <p class="poster-meta">{{ item.year || '' }}</p>
            </div>
          </div>
        </div>
      </section>

    </template>
  </div>
</template>

<style scoped>
.home-page { display: flex; flex-direction: column; gap: 2rem; }

/* Loading / Error */
.loading-screen {
  display: flex; flex-direction: column; align-items: center;
  justify-content: center; padding: 5rem; gap: 1rem; color: #666;
}
.spinner {
  width: 48px; height: 48px;
  border: 4px solid #e0e0e0; border-left-color: #e5a00d;
  border-radius: 50%; animation: spin 0.8s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }

.error-card {
  background: white; border: 2px solid #f44336; border-radius: 12px;
  padding: 2rem; text-align: center;
}
.error-title { font-size: 1.2rem; font-weight: 700; color: #d32f2f; margin: 0 0 0.5rem; }
.error-msg   { color: #666; margin: 0 0 1.5rem; }

/* Section */
.section { background: white; border-radius: 12px; padding: 1.75rem; box-shadow: 0 1px 4px rgba(0,0,0,0.07); }
.section-title {
  margin: 0 0 1.25rem; font-size: 1.1rem; font-weight: 700;
  color: #1a1a2e; display: flex; align-items: center; gap: 0.6rem;
  flex-wrap: wrap;
}
.total-size {
  margin-left: auto; font-size: 0.85rem; font-weight: 600;
  background: #f0f2f5; padding: 0.25rem 0.75rem; border-radius: 20px; color: #555;
}
.badge {
  background: #e5a00d; color: white; border-radius: 20px;
  padding: 0.15rem 0.6rem; font-size: 0.8rem; font-weight: 700;
}
.empty-state { color: #aaa; text-align: center; padding: 1.5rem; font-size: 0.95rem; }

/* Storage */
.storage-loading {
  display: flex; align-items: center; gap: 0.75rem; color: #888; font-size: 0.9rem; padding: 0.5rem 0;
}
.mini-spinner {
  width: 18px; height: 18px; flex-shrink: 0;
  border: 2px solid #eee; border-left-color: #e5a00d;
  border-radius: 50%; animation: spin 0.8s linear infinite;
}
.storage-list { display: flex; flex-direction: column; gap: 0.9rem; }
.storage-row {
  display: grid;
  grid-template-columns: 200px 1fr 90px;
  align-items: center;
  gap: 1rem;
}
.storage-label { display: flex; align-items: center; gap: 0.65rem; min-width: 0; }
.storage-icon  { font-size: 1.4rem; flex-shrink: 0; }
.storage-name-wrap { display: flex; flex-direction: column; min-width: 0; }
.storage-name  { font-weight: 600; font-size: 0.9rem; color: #222; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.storage-count { font-size: 0.75rem; color: #aaa; }
.storage-bar-wrap { display: flex; align-items: center; gap: 0.6rem; }
.storage-bar   { flex: 1; height: 8px; background: #f0f0f0; border-radius: 4px; overflow: hidden; }
.storage-bar-fill { height: 100%; border-radius: 4px; transition: width 0.6s ease; }
.storage-pct   { font-size: 0.78rem; color: #aaa; width: 32px; text-align: right; flex-shrink: 0; }
.storage-size  { font-size: 0.9rem; font-weight: 700; color: #333; text-align: right; }
.storage-error { color: #f44336; font-size: 0.8rem; }

@media (max-width: 640px) {
  .storage-row { grid-template-columns: 1fr auto; grid-template-rows: auto auto; }
  .storage-bar-wrap { grid-column: 1 / -1; }
  .storage-size { grid-row: 1; }
}

/* Server info grid */
.info-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem; }
.info-card {
  background: #f8f9fa; border-radius: 8px; padding: 1rem;
  display: flex; flex-direction: column; gap: 0.3rem;
}
.info-label { font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.5px; color: #999; font-weight: 600; }
.info-value { font-size: 1rem; font-weight: 600; color: #333; }
.mono { font-family: monospace; font-size: 0.85rem; }

/* Sessions */
.sessions-list { display: flex; flex-direction: column; gap: 1rem; }
.session-card {
  display: flex; gap: 1rem; border: 1px solid #eee;
  border-radius: 8px; overflow: hidden;
  transition: box-shadow 0.2s;
}
.session-card:hover { box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
.session-poster {
  width: 80px; flex-shrink: 0; background: #1a1a2e;
  display: flex; align-items: center; justify-content: center; position: relative;
}
.session-poster img { width: 100%; height: 100%; object-fit: cover; }
.session-type-icon { font-size: 1.8rem; }
.session-info { flex: 1; padding: 1rem; display: flex; flex-direction: column; gap: 0.4rem; }
.session-header { display: flex; align-items: center; gap: 0.6rem; }
.state-icon { font-size: 1.1rem; }
.session-title { font-weight: 700; color: #222; flex: 1; }
.session-state { font-size: 0.78rem; text-transform: capitalize; color: #999; }
.session-meta { margin: 0; font-size: 0.85rem; color: #666; }
.progress-row { display: flex; align-items: center; gap: 0.75rem; margin-top: 0.25rem; }
.progress-bar { flex: 1; height: 5px; background: #eee; border-radius: 3px; overflow: hidden; }
.progress-fill { height: 100%; background: #e5a00d; border-radius: 3px; transition: width 1s linear; }
.progress-time { font-size: 0.78rem; color: #aaa; white-space: nowrap; }

/* Recently Added poster grid */
.poster-grid {
  display: grid; grid-template-columns: repeat(auto-fill, minmax(120px, 1fr)); gap: 1rem;
}
.poster-card { border-radius: 8px; overflow: hidden; transition: transform 0.2s, box-shadow 0.2s; }
.poster-card:hover { transform: translateY(-4px); box-shadow: 0 6px 16px rgba(0,0,0,0.15); }
.poster-img {
  aspect-ratio: 2/3; background: #1a1a2e; position: relative;
  display: flex; align-items: center; justify-content: center;
}
.poster-img img { width: 100%; height: 100%; object-fit: cover; }
.poster-img.no-img img { display: none; }
.poster-type { font-size: 2rem; }
.poster-info { background: white; padding: 0.5rem 0.6rem; }
.poster-title {
  margin: 0; font-size: 0.82rem; font-weight: 600; color: #333;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.poster-meta { margin: 0.15rem 0 0; font-size: 0.75rem; color: #aaa; }

.btn {
  background: #e5a00d; color: white; border: none; border-radius: 6px;
  padding: 0.65rem 1.5rem; font-weight: 600; cursor: pointer;
}
.btn:hover { background: #c8880b; }

@media (max-width: 640px) {
  .section { padding: 1.25rem; }
  .poster-grid { grid-template-columns: repeat(auto-fill, minmax(95px, 1fr)); }
}
</style>
