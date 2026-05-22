<script setup>
import PlaylistBuilder from '../components/PlaylistBuilder.vue'
</script>

<template>
  <div class="playlist-page">
    <div class="page-header">
      <h1>📋 Playlist Creator</h1>
      <p>Search your Plex library by title and build an ordered playlist. Supports movies, whole TV seasons, and specific episode ranges.</p>
    </div>
    <PlaylistBuilder />
  </div>
</template>

<style scoped>
.playlist-page { display: flex; flex-direction: column; gap: 1.5rem; }

.page-header {
  background: white;
  border-radius: 12px;
  padding: 1.75rem;
  box-shadow: 0 1px 4px rgba(0,0,0,0.07);
  border-left: 4px solid #e5a00d;
}
.page-header h1 { margin: 0 0 0.5rem; font-size: 1.6rem; color: #1a1a2e; }
.page-header p  { margin: 0; color: #666; font-size: 0.95rem; line-height: 1.5; }
</style>
