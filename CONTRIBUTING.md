# Contributing to Plex Helper

Thank you for taking the time to contribute! 🎉

---

## Table of Contents

- [Getting Started](#getting-started)
- [How to Contribute](#how-to-contribute)
- [Reporting Bugs](#reporting-bugs)
- [Suggesting Features](#suggesting-features)
- [Pull Request Guidelines](#pull-request-guidelines)
- [Code Style](#code-style)
- [Security](#security)

---

## Getting Started

1. **Fork** the repository on GitHub
2. **Clone** your fork locally:
   ```bash
   git clone https://github.com/your-username/plex-helper.git
   cd plex-helper
   ```
3. **Install** dependencies:
   ```bash
   npm install
   ```
4. **Configure** your environment:
   ```bash
   cp .env.example .env
   # Edit .env with your Plex server IP and token
   ```
5. **Run** the dev server:
   ```bash
   npm run dev
   ```

---

## How to Contribute

### Reporting Bugs

Before opening an issue, please:
- Check the [existing issues](https://github.com/milbar/plex-helper/issues) to avoid duplicates
- Make sure you can reproduce the bug on the latest commit

When opening a bug report, include:
- **Description** — what happened vs. what you expected
- **Steps to reproduce** — be as specific as possible
- **Environment** — OS, browser, Node.js version, Plex server version
- **Console errors** — paste any errors from browser DevTools
- **Plex API response** (if relevant) — with your token/IP redacted

### Suggesting Features

Open an issue with the `enhancement` label and describe:
- **The problem** your feature solves
- **Your proposed solution**
- **Alternatives you considered**

---

## Pull Request Guidelines

1. **Create a branch** from `main` with a descriptive name:
   ```bash
   git checkout -b feat/my-new-feature
   # or
   git checkout -b fix/bug-description
   ```

2. **Keep PRs focused** — one feature or fix per PR

3. **Test your changes** against a real Plex server before submitting

4. **Write a clear PR description**:
   - What was changed and why
   - Screenshots if UI changed
   - Any breaking changes

5. **Never commit** your `.env` file or any credentials

6. Open the PR against the `main` branch

### Branch Naming

| Type | Pattern | Example |
|------|---------|---------|
| Feature | `feat/short-description` | `feat/search-filter` |
| Bug fix | `fix/short-description` | `fix/episode-count` |
| Documentation | `docs/short-description` | `docs/api-notes` |
| Refactor | `refactor/short-description` | `refactor/service-cleanup` |

---

## Code Style

This project uses **Vue 3 Composition API** with `<script setup>`. Please follow these conventions:

### Vue Components
- Use `<script setup>` syntax
- Keep components in `src/components/` (reusable) or `src/pages/` (route-level)
- Use **scoped CSS** — avoid global styles in components
- Component names: `PascalCase.vue`

### JavaScript
- Use `const` / `let`, never `var`
- Prefer `async/await` over `.then()` chains
- All Plex API calls go through `src/services/plexService.js` — don't call axios directly from components
- Use optional chaining (`?.`) and nullish coalescing (`??`) for safe access

### File structure
```
src/
├── pages/        # One file per route
├── components/   # Reusable components only
├── services/     # API and business logic
└── router/       # Route definitions only
```

### Example service method

```js
async getMyData(id) {
  try {
    const response = await plexClient.get(`/some/endpoint/${id}`)
    return response.data.MediaContainer?.Metadata || []
  } catch (err) {
    console.warn('getMyData error:', err)
    return []
  }
},
```

---

## Security

> ⚠️ **Never include credentials in your code or commits.**

- `.env` is gitignored — keep tokens and IPs there only
- If you accidentally commit a token, [revoke it immediately in Plex settings](https://app.plex.tv/desktop/#!/settings/account) and rotate it
- Do not add any hardcoded IP addresses, tokens, or credentials anywhere in the source files
- If you discover a security vulnerability, please **open a private issue** rather than a public one

---

## Questions?

Open a [GitHub Discussion](https://github.com/milbar/plex-helper/discussions) or an issue with the `question` label.

Thank you for contributing! 🙌
