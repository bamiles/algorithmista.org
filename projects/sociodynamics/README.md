# 100-Agent Social Simulation — Frontend

Modular Vite + React + Tailwind frontend for the 100-Agent LLM Social Simulation, supporting both an in-browser deterministic mock engine and the FastAPI + PydanticAI backend.

## Project Structure

```
social_sim_frontend/
├── index.html
├── package.json
├── vite.config.js          # Dev proxy for /api -> http://localhost:8000
├── tailwind.config.js
├── postcss.config.js
├── .env.example
└── src/
    ├── main.jsx
    ├── index.css
    ├── App.jsx             # Stage routing, playback loop, shared layout
    ├── engine/
    │   ├── constants.js    # Traits, presets, speeds, edge modes
    │   ├── mockBackend.js  # In-browser deterministic simulation engine
    │   ├── apiBackend.js   # FastAPI HTTP + SSE client (/api/v1/simulations)
    │   └── index.js        # Backend selector (mock vs. FastAPI)
    ├── utils/
    │   └── analytics.js    # Pure metrics for all 5 Analysis views
    └── components/
        ├── CoverView.jsx
        ├── SetupView.jsx
        ├── NetworkCanvas.jsx
        ├── TranscriptCard.jsx
        ├── AgentInspector.jsx
        └── AnalyticsView.jsx
```

## Quick Start

```bash
npm install
npm run dev
```

By default, the app runs against the in-browser mock engine (`src/engine/mockBackend.js`).

## Connecting to the FastAPI Backend

1. Start the FastAPI server (default `http://localhost:8000`).
2. Copy `.env.example` to `.env` and enable the API client:

```env
VITE_USE_FASTAPI=true
```

Vite proxies `/api/*` to `http://localhost:8000` automatically during development. To target a different host, set `VITE_API_BASE_URL` (for production builds) or `VITE_API_PROXY_TARGET` (for dev proxy).
