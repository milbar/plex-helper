import { createRouter, createWebHashHistory } from 'vue-router'
import HomePage from '../pages/HomePage.vue'
import PlaylistPage from '../pages/PlaylistPage.vue'
import LibraryPage from '../pages/LibraryPage.vue'

const routes = [
  { path: '/',         name: 'home',     component: HomePage },
  { path: '/playlist', name: 'playlist', component: PlaylistPage },
  { path: '/library',  name: 'library',  component: LibraryPage },
]

export default createRouter({
  history: createWebHashHistory(),
  routes,
})
