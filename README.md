# 🎬 Plex Helper

A Vue 3 web app to manage and browse your self-hosted Plex Media Server. Features a multi-page UI with a server dashboard, library browser, and a powerful playlist creator.

![Vue 3](https://img.shields.io/badge/Vue-3-4FC08D?logo=vue.js&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Contributing](https://img.shields.io/badge/contributions-welcome-brightgreen.svg)](CONTRIBUTING.md)

---

## Features

### 🏠 Home
- Server name, version, platform and machine ID
- **Storage usage** per library (Movies, TV Shows, Music, etc.) with visual bar chart
- **Now Playing** — live sessions with user, device, progress bar (auto-refreshes every 5s)
- **Recently Added** — poster grid of the latest content

### 📋 Playlist Creator
- Paste any list of titles (one per line) and instantly match them against your Plex library
- Supports **movies**, **whole seasons**, and **specific episode ranges**
- Visual found / not-found status with original title matching (ignores translated titles)
- Creates the playlist directly in Plex with one click, preserving order

**Supported formats:**
```
The Dark Knight
Breaking Bad (season 1)
Breaking Bad (season 2, eps 1-6)
Game of Thrones S01E01-E03
```

### 📚 Library Browser
- Browse all libraries (Movies, TV, Music, Photos) via tabs
- Client-side title filter
- Poster grid with original title display

---

## Getting Started

### Prerequisites
- Node.js ≥ 20.19.0
- A running Plex Media Server on your local network

### Installation

```bash
git clone https://github.com/milbar/plex-helper.git
cd plex-helper
npm install
```

### Configuration

Copy the example env file and fill in your values:

```bash
cp .env.example .env
```

Edit `.env`:

```env
VITE_PLEX_IP=192.168.1.100        # IP of your Plex server
VITE_PLEX_PORT=32400               # Port (default: 32400)
VITE_PLEX_TOKEN=your_token_here    # Your Plex auth token (see below)
```

> ⚠️ **`.env` is listed in `.gitignore` and will never be committed.**

#### Finding your Plex Token

1. Open Plex Web, play anything
2. Open browser DevTools → Network tab
3. Look for any request — find the `X-Plex-Token` header value

Or see the [official guide](https://support.plex.tv/articles/204059436-finding-an-authentication-token-x-plex-token/).

### Run

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173)

### Build for Production

```bash
npm run build
```

Output goes to `dist/`.

---

## Tech Stack

| | |
|---|---|
| Framework | Vue 3 (Composition API + `<script setup>`) |
| Bundler | Vite 8 |
| Routing | Vue Router 4 |
| HTTP | Axios |
| Styling | Scoped CSS (no external UI framework) |

---

## Project Structure

```
src/
├── App.vue              # App shell — sticky nav + <RouterView>
├── main.js
├── router/
│   └── index.js         # Route definitions
├── pages/
│   ├── HomePage.vue     # Dashboard: server info, storage, sessions, recent
│   ├── PlaylistPage.vue # Playlist creator page
│   └── LibraryPage.vue  # Library browser page
├── components/
│   └── PlaylistBuilder.vue  # Core playlist builder component
└── services/
    └── plexService.js   # All Plex API calls
```

---

## Security Notes

- `.env` is **gitignored** — your IP and token stay local
- All API calls go directly from your browser to your local Plex server (no backend, no relay)
- Never commit your `.env` file

---

## Contributing

Contributions, bug reports and feature requests are welcome!
See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines on how to get started.

---

## License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.