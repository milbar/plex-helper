# AGENTS.md

This file provides guidance for AI coding assistants (GitHub Copilot, Cursor, Claude, Codex, etc.) working on this repository. Read this before making any changes.

---

## Project Overview

**Plex Helper** is a Vue 3 single-page application that communicates directly with a self-hosted [Plex Media Server](https://www.plex.tv/) via its local HTTP API. There is no backend — all calls go from the browser to the Plex server.

- **Framework:** Vue 3 with `<script setup>` (Composition API)
- **Build tool:** Vite 8
- **Router:** Vue Router 4 (hash history)
- **HTTP:** Axios (single configured instance in `plexService.js`)
- **Styling:** Scoped CSS only — no external UI framework (Tailwind, Vuetify, etc.)
- **State:** No Vuex / Pinia — local `ref`/`computed` per component is sufficient

---

## Repository Structure

```
/
├── .env.example          # Safe template — copy to .env and fill in values
├── .env                  # gitignored — contains real IP and token
├── index.html            # Entry HTML (title: "Plex Helper")
├── vite.config.js
├── src/
│   ├── main.js           # Creates Vue app, registers router
│   ├── App.vue           # Sticky nav shell + <RouterView>
│   ├── router/
│   │   └── index.js      # Route table — add new pages here
│   ├── pages/            # One file per route (route-level components)
│   │   ├── HomePage.vue      # /  — server info, storage, sessions, recently added
│   │   ├── PlaylistPage.vue  # /playlist
│   │   └── LibraryPage.vue   # /library
│   ├── components/       # Reusable components (used by multiple pages)
│   │   └── PlaylistBuilder.vue
│   └── services/
│       └── plexService.js    # ALL Plex API calls live here
```

---

## Environment Variables

All config comes from `.env` (gitignored). Never hardcode these values in source files.

| Variable | Description | Default fallback in code |
|---|---|---|
| `VITE_PLEX_IP` | IP of Plex server | `192.168.60.250` |
| `VITE_PLEX_PORT` | Plex HTTP port | `32400` |
| `VITE_PLEX_TOKEN` | Auth token (`X-Plex-Token` header) | _(empty — unauthenticated)_ |

Access in source files:
```js
import.meta.env.VITE_PLEX_IP
import.meta.env.VITE_PLEX_TOKEN
```

The Axios instance in `plexService.js` already injects the token header automatically. Do not add it manually elsewhere.

---

## The Plex API

The Plex server exposes a REST API at `http://{IP}:{PORT}`. All responses are JSON when the header `Accept: application/json` is set (already done in the Axios instance).

### Key endpoints used

| Endpoint | Returns |
|---|---|
| `GET /` | Server info (`MediaContainer` with `machineIdentifier`, `version`, `platform`, etc.) |
| `GET /library/sections` | All libraries (`Directory[]`) |
| `GET /library/sections/{key}/all` | Top-level items (movies, shows, artists) |
| `GET /library/sections/{key}/allLeaves` | Leaf items with file sizes (episodes, tracks, movies) |
| `GET /library/sections/{key}/recentlyAdded` | Recently added per section |
| `GET /library/recentlyAdded` | Recently added across all sections |
| `GET /library/metadata/{ratingKey}/children` | Children (seasons of a show, episodes of a season) |
| `GET /search?query={q}` | Cross-library search |
| `GET /sessions` | Active playback sessions |
| `POST /playlists?title=&type=video&smart=0&uri=` | Create playlist (requires at least one item URI) |
| `PUT /playlists/{id}/items?uri=` | Append item to playlist |

### Item URI format (for playlists)
```
server://{machineIdentifier}/com.plexapp.plugins.library/library/metadata/{ratingKey}
```
`machineIdentifier` comes from `GET /`. `ratingKey` is the numeric ID on each item.

### Important field names
- `ratingKey` — numeric ID (use for API calls, e.g. `/library/metadata/{ratingKey}/children`)
- `key` — full path string (e.g. `/library/metadata/1234`) — do **not** use as a URL segment
- `title` — localized/translated title
- `originalTitle` — original language title (prefer this for matching)
- `Media[].Part[].size` — file size in bytes (only present on leaf items: movies, episodes, tracks)

---

## Service Layer (`plexService.js`)

**All Plex API calls must go through `plexService.js`.** Never import axios or call `fetch` directly from a component.

### Adding a new API method

```js
// plexService.js
async getMyNewData(param) {
  try {
    const response = await plexClient.get(`/some/endpoint/${param}`)
    return response.data.MediaContainer?.Metadata || []
  } catch (err) {
    console.warn('getMyNewData error:', err)
    return []   // always return a safe fallback, don't throw unless the caller needs to handle it
  }
},
```

### Conventions
- Methods that return lists always fall back to `[]` on error (never `null`)
- Methods that return objects (e.g. server info) may throw — callers should wrap in `try/catch`
- Use `ratingKey` (not `key`) when constructing `/library/metadata/{id}` URLs
- Use `/allLeaves` (not `/all`) when you need file sizes — `/all` only has sizes for movie-type libraries

---

## Component Conventions

### Pages (`src/pages/`)
- Thin — mostly call service methods and pass data to child components
- Handle loading, error, and empty states themselves
- Use `onMounted` for initial data load; `onUnmounted` to clear intervals

### Components (`src/components/`)
- Self-contained — receive data via props or fetch their own via `plexService`
- Always use `<style scoped>`
- No global CSS side-effects

### Template patterns

```vue
<div v-if="loading">…spinner…</div>
<div v-else-if="error">…error message…</div>
<div v-else-if="items.length === 0">…empty state…</div>
<div v-else>…actual content…</div>
```

---

## Styling

- **Scoped CSS only** — every component has `<style scoped>`
- **No external CSS framework** — do not add Tailwind, Bootstrap, Vuetify, etc.
- **Design tokens** (use these consistently):
  - Primary accent: `#e5a00d` (Plex gold)
  - Dark header/nav: `#1a1a2e`
  - Page background: `#f0f2f5`
  - Card background: `white`
  - Card shadow: `0 1px 4px rgba(0,0,0,0.07)`
  - Card border-radius: `12px` (sections), `8px` (items)
- Responsive breakpoints: `640px` (mobile), `768px` (tablet)
- Animations: prefer `transition` over `animation`; use `0.2s ease` as default

---

## Routing

Routes are defined in `src/router/index.js`. The router uses **hash history** (`createWebHashHistory`) so it works without server-side configuration.

To add a new page:
1. Create `src/pages/MyPage.vue`
2. Add the route to `src/router/index.js`
3. Add a nav item in `src/App.vue` (`navItems` array)

---

## Do's and Don'ts

### ✅ Do
- Use `ratingKey` for all API URL construction
- Use `/allLeaves` when aggregating file sizes
- Prefer `originalTitle` over `title` when matching user input to library items
- Keep all Plex API logic in `plexService.js`
- Use optional chaining (`?.`) and nullish coalescing (`??`) for Plex API responses — the schema varies between server versions
- Show a loading state while async data is fetching
- Refresh session data on an interval (`setInterval`) and clear it on `onUnmounted`

### ❌ Don't
- Don't commit `.env` — it's gitignored for a reason
- Don't hardcode IP addresses, tokens, or credentials anywhere in source files
- Don't use `item.key` as a path segment in API URLs (it's a full path, not an ID)
- Don't call Axios directly from components
- Don't add a global state manager (Vuex/Pinia) unless the app grows significantly
- Don't use `/all` when you need file sizes for TV Show or Music libraries (use `/allLeaves`)
- Don't import unused dependencies

---

## Common Pitfalls

| Pitfall | Correct approach |
|---|---|
| `item.key` in URL → double path (`/library/metadata//library/metadata/123`) | Use `item.ratingKey` |
| `/all` returns 0 bytes for TV/Music | Use `/allLeaves` to get episodes/tracks with `Media.Part.size` |
| Search returns episode instead of show | When `parsed.season` is set, filter results to `item.type === 'show'` first |
| Translated title doesn't match user input | Score `item.originalTitle` higher than `item.title` in matching logic |
| Playlist creation returns 400 | `POST /playlists` requires at least one `uri` param — empty playlists are not allowed |

---

## Running Locally

```bash
npm install
cp .env.example .env   # then edit .env with your Plex server details
npm run dev            # http://localhost:5173
npm run build          # production build → dist/
```
