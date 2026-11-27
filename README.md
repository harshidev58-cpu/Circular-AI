# CircularAI India

> **Note:** Private configuration files (e.g., `.env`, `.pem`) are excluded from version control via `.gitignore` to protect sensitive data.

CircularAI India is a student prototype for the SEVA FIRST / SFIC DTU Innovation Challenge (Screen-2). It is a safety-gated battery lifecycle decision layer built with Next.js 14, TypeScript, and Tailwind CSS that routes a retired EV battery to `CONTINUE_EV`, `REPAIR`, `SECOND_LIFE`, `RECYCLE`, or `TEST_REQUIRED`.

## Core Capabilities (Implemented)

- **Safety-First Decision Engine** (`src/lib/decisionEngine.ts`): Deterministic, explainable rules engine evaluating thermal and diagnostic safety limits before any health-band routing.
- **Battery Passport & Tag Scan** (`/passport`, `/scan`): Displays simulated battery telemetry, QR tag scanning/lookup, and live decision engine output.
- **Live Reasoning & Analysis** (`/intelligence`, `/analysis`): Step-by-step evaluation of inputs, thresholds, and reasoning explanations.
- **Transparency & Roadmap** (`/about`, `/roadmap`): Clear separation of implemented code vs. simulated data and future-phase concepts.

## Vision Concepts (Not Yet Built)

Pages grouped under **Vision (not yet built)** in the navigation (`/dashboard`, `/journey`, `/battery-journey`, `/energy`, `/marketplace`, `/logistics`, `/government`, `/command`, `/mission`) are UI concept previews with illustrative placeholder data. See `docs/ASSUMPTIONS.md` for a full list of illustrative values.

## Setup & Installation

### Prerequisites

- Node.js 18+
- npm

### Local Development

```bash
# 1. Install dependencies
npm install

# 2. Run development server
npm run dev

# 3. Build for production
npm run build
npm run start
```

Open `http://localhost:3000` in your browser.
