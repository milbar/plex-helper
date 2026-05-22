<script setup>
import { ref, onMounted, computed } from 'vue'
import { plexService } from '../services/plexService'

const libraries    = ref([])
const activeLib    = ref(null)
const items        = ref([])
const searchFilter = ref('')
const loading      = ref(true)
const loadingItems = ref(false)

const plexBase = `http://${import.meta.env.VITE_PLEX_IP || '192.168.60.250'}:${import.meta.env.VITE_PLEX_PORT || '32400'}`

onMounted(async () => {
  libraries.value = await plexService.getLibraries()
  loading.value   = false
  if (libraries.value.length) selectLibrary(libraries.value[0])
})

const selectLibrary = async (lib) => {
  activeLib.value    = lib
  searchFilter.value = ''
  loadingItems.value = true
  items.value        = await plexService.getLibraryItems(lib.key, 200)
  loadingItems.value = false
}

const filteredItems = computed(() => {
  const q = searchFilter.value.toLowerCase()
  if (!q) return items.value
  return items.value.filter(i =>
    (i.title || '').toLowerCase().includes(q) ||
    (i.originalTitle || '').toLowerCase().includes(q)
  )
})

const typeIcon = (t) => ({ movie:'🎬', show:'📺', artist:'🎤', album:'💿', photo:'📷' }[t] || '📦')
const libIcon  = (t) => ({ movie:'🎬', show:'📺', artist:'🎵', photo:'📷' }[t] || '📚')
</script>

<template>
  <div class="library-page">

    <div v-if="loading" class="loading-state">
      <div class="spinner"></div>
      <p>Loading libraries…</p>
    </div>

    <template v-else>
      <!-- Library tabs -->
      <div class="library-tabs-wrap">
        <div class="library-tabs">
          <button
            v-for="lib in libraries" :key="lib.key"
            @click="selectLibrary(lib)"
            :class="['lib-tab', { active: activeLib?.key === lib.key }]"
          >
            {{ libIcon(lib.type) }} {{ lib.title }}
            <span class="lib-count">{{ activeLib?.key === lib.key ? filteredItems.length : '' }}</span>
          </button>
        </div>
      </div>

      <!-- Search filter -->
      <div class="filter-bar">
        <input
          v-model="searchFilter"
          type="text"
          placeholder="Filter by title…"
          class="filter-input"
        />
        <span class="filter-count">{{ filteredItems.length }} items</span>
      </div>

      <!-- Items -->
      <div v-if="loadingItems" class="loading-state">
        <div class="spinner"></div>
        <p>Loading…</p>
      </div>

      <div v-else-if="filteredItems.length === 0" class="empty-state">
        No items found
      </div>

      <div v-else class="items-grid">
        <div v-for="item in filteredItems" :key="item.key" class="item-card">
          <div class="item-poster">
            <img
              v-if="item.thumb"
              :src="`${plexBase}${item.thumb}`"
              :alt="item.title"
              onerror="this.parentElement.classList.add('no-img')"
            />
            <span class="item-type">{{ typeIcon(item.type) }}</span>
          </div>
          <div class="item-info">
            <p class="item-title" :title="item.title">{{ item.originalTitle || item.title }}</p>
            <p v-if="item.originalTitle && item.originalTitle !== item.title" class="item-trans">{{ item.title }}</p>
            <p class="item-meta">{{ item.year || '' }}</p>
          </div>
        </div>
      </div>

    </template>
  </div>
</template>

<style scoped>
.library-page { display: flex; flex-direction: column; gap: 1.25rem; }

.loading-state {
  display: flex; flex-direction: column; align-items: center;
  padding: 4rem; gap: 1rem; color: #999;
}
.spinner {
  width: 40px; height: 40px;
  border: 3px solid #eee; border-left-color: #e5a00d;
  border-radius: 50%; animation: spin 0.8s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }
.empty-state { text-align: center; padding: 3rem; color: #aaa; }

/* Library tabs */
.library-tabs-wrap {
  background: white; border-radius: 12px; padding: 0.75rem;
  box-shadow: 0 1px 4px rgba(0,0,0,0.07); overflow-x: auto;
}
.library-tabs { display: flex; gap: 0.5rem; flex-wrap: wrap; }
.lib-tab {
  padding: 0.55rem 1.1rem; border: 2px solid #eee; background: white;
  border-radius: 6px; cursor: pointer; font-weight: 500; font-size: 0.9rem;
  transition: all 0.2s; white-space: nowrap; display: flex; align-items: center; gap: 0.4rem;
}
.lib-tab:hover  { border-color: #e5a00d; color: #c8880b; }
.lib-tab.active { background: #e5a00d; border-color: #e5a00d; color: white; }
.lib-count { font-size: 0.75rem; opacity: 0.7; }

/* Filter */
.filter-bar {
  display: flex; align-items: center; gap: 1rem;
  background: white; border-radius: 10px; padding: 0.75rem 1rem;
  box-shadow: 0 1px 4px rgba(0,0,0,0.07);
}
.filter-input {
  flex: 1; border: none; outline: none; font-size: 0.95rem; color: #333;
  background: transparent;
}
.filter-count { font-size: 0.85rem; color: #aaa; white-space: nowrap; }

/* Grid */
.items-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(130px, 1fr));
  gap: 1rem;
}
.item-card {
  border-radius: 8px; overflow: hidden; background: white;
  box-shadow: 0 1px 4px rgba(0,0,0,0.08);
  transition: transform 0.2s, box-shadow 0.2s;
}
.item-card:hover { transform: translateY(-4px); box-shadow: 0 6px 16px rgba(0,0,0,0.12); }
.item-poster {
  aspect-ratio: 2/3; background: #1a1a2e;
  display: flex; align-items: center; justify-content: center;
  position: relative; overflow: hidden;
}
.item-poster img { width: 100%; height: 100%; object-fit: cover; }
.item-poster.no-img img { display: none; }
.item-type { font-size: 2rem; }
.item-info { padding: 0.6rem 0.7rem; }
.item-title {
  margin: 0; font-size: 0.82rem; font-weight: 600; color: #222;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.item-trans {
  margin: 0.15rem 0 0; font-size: 0.75rem; color: #aaa; font-style: italic;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.item-meta { margin: 0.15rem 0 0; font-size: 0.75rem; color: #bbb; }

@media (max-width: 640px) {
  .items-grid { grid-template-columns: repeat(auto-fill, minmax(100px, 1fr)); }
}
</style>
