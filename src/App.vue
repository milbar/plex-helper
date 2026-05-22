<script setup>
import { useRoute } from 'vue-router'

const plexServer = `${import.meta.env.VITE_PLEX_IP || '192.168.60.250'}:${import.meta.env.VITE_PLEX_PORT || '32400'}`
const route = useRoute()

const navItems = [
  { to: '/',         label: '🏠 Home' },
  { to: '/playlist', label: '📋 Playlist Creator' },
  { to: '/library',  label: '📚 Library' },
]
</script>

<template>
  <div id="app">
    <header>
      <div class="header-top">
        <div class="brand">
          <span class="brand-icon">🎬</span>
          <div>
            <h1>Plex Helper</h1>
            <span class="server-address">{{ plexServer }}</span>
          </div>
        </div>
      </div>
      <nav>
        <RouterLink
          v-for="item in navItems"
          :key="item.to"
          :to="item.to"
          :class="['nav-link', { active: route.path === item.to }]"
        >
          {{ item.label }}
        </RouterLink>
      </nav>
    </header>

    <main class="page-container">
      <RouterView />
    </main>

    <footer>
      <p>Plex Helper · {{ plexServer }}</p>
    </footer>
  </div>
</template>

<style scoped>
#app {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: #f0f2f5;
}

header {
  background: #1a1a2e;
  color: white;
  box-shadow: 0 2px 12px rgba(0,0,0,0.4);
  position: sticky;
  top: 0;
  z-index: 100;
}

.header-top {
  padding: 1rem 2rem 0.75rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.brand {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.brand-icon {
  font-size: 2rem;
}

.brand h1 {
  margin: 0;
  font-size: 1.4rem;
  font-weight: 700;
  letter-spacing: 0.5px;
}

.server-address {
  font-size: 0.75rem;
  opacity: 0.5;
  font-family: monospace;
  letter-spacing: 0.5px;
}

nav {
  display: flex;
  padding: 0 2rem;
  gap: 0.25rem;
  border-top: 1px solid rgba(255,255,255,0.07);
}

.nav-link {
  padding: 0.75rem 1.25rem;
  color: rgba(255,255,255,0.6);
  text-decoration: none;
  font-size: 0.9rem;
  font-weight: 500;
  border-bottom: 3px solid transparent;
  transition: all 0.2s ease;
}

.nav-link:hover {
  color: white;
  background: rgba(255,255,255,0.05);
}

.nav-link.active {
  color: #e5a00d;
  border-bottom-color: #e5a00d;
}

.page-container {
  flex: 1;
  max-width: 1200px;
  width: 100%;
  margin: 0 auto;
  padding: 2rem 1.5rem;
}

footer {
  background: #111;
  color: rgba(255,255,255,0.3);
  text-align: center;
  padding: 1rem;
  font-size: 0.8rem;
}

footer p { margin: 0; }

@media (max-width: 768px) {
  .header-top { padding: 0.75rem 1rem 0.5rem; }
  nav { padding: 0 1rem; overflow-x: auto; }
  .nav-link { padding: 0.65rem 0.9rem; font-size: 0.85rem; white-space: nowrap; }
  .page-container { padding: 1rem; }
}
</style>