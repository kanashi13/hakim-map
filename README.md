

```markdown
# 🗺️ Hakim Map — Interactive Campus Map

An interactive, multi-view campus navigation app for **Hakim Sabzevari University (HSU)** — featuring a 3D campus view, a 2D map, a searchable directory, route planning, and live weather.

---

## ✨ Features

- **🧭 3D Campus View** — Explore the campus in three dimensions with interactive models and textures.
- **🗺️ 2D Map View** — A clean, lightweight top-down view of the campus layout.
- **📖 Directory** — Browse and search campus locations (dining, dorms, admin, gates, park, and more).
- **📍 Location Detail Drawer** — View details, photos, and information for any selected location.
- **🧭 Route Planner** — Plan walking directions between two campus spots.
- **🌤️ Weather** — Real-time campus weather via a dedicated weather service.

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Framework | [React](https://react.dev/) |
| Language | [TypeScript](https://www.typescriptlang.org/) |
| Build Tool | [Vite](https://vitejs.dev/) |
| Package Manager | [Bun](https://bun.sh/) |
| 3D Rendering | Three.js (via `src/scene/`) |

---

## 📁 Project Structure

```
hakim-map-pro/
├── public/
│   └── assets/           # Static images (campus photos, map, etc.)
├── src/
│   ├── components/       # UI components (views, drawers)
│   ├── data/             # Campus location data
│   ├── scene/            # 3D models & textures
│   ├── services/         # Weather service & external integrations
│   ├── types/            # Shared TypeScript types
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
├── .env.example          # Environment variable template
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```
