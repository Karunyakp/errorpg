# Mallow's Missing Garden

> *"Somewhere between lost and found, a little magic grows."*

Built for **haX.baby Hack404 (Cute World)**, **Mallow's Missing Garden** transforms an ordinary HTTP 404 error into an illustrated European watercolor storybook village tended by **Mallow**, a tiny mouse garden keeper and lost-letter collector.

---

## Project Overview

When a visitor wanders to a missing top-level or nested URL (such as `/this-page-does-not-exist` or `/garden/flowers/missing-page`), the Express server responds directly at that URL with a **genuine HTTP 404 status code** (never redirecting to `/404` or returning `200`).

Inside the custom 404 experience, visitors discover:

1. **Hand-Painted Dynamic "Lost & Found" 404 Header** — A dedicated watercolor signboard header (`LostAndFoundHeader.tsx`) for 404 pages whose painted village footpath, hanging brass lanterns (1 to 3), compass flourish, and field notes dynamically adapt to the length and folder depth of the missing URL.
2. **The Watercolor Storybook Village Hero** — Hand-painted watercolor miniature village scene featuring pastel cottages, oversized blossoms, red-spotted mushrooms, wild strawberries, a cozy woodland animal post office, Mallow holding a returned envelope, a serrated `404 — LOST IN THE GARDEN` postal stamp, and a handwritten address tag showing the exact missing URL and its deterministically assigned seed variety.
3. **Helpful 404 Wayfinding (Smart Signpost & 3 Languages)** — Always-visible **"Take me home"** (`/`), safe **"Go back"** (falls back cleanly to `/` when no same-origin history exists), URL-aware route suggestions, and an accessible 3-language escape toggle (`English · हिन्दी · 日本語`) so visitors can leave anytime without completing the interaction.
4. **The Lost Seed Ritual (5-Step Interactive Sequence)** — Open Mallow's wax-sealed envelope, read the handwritten note (*"Every lost page leaves a little seed behind. Would you help me plant it?"*), plant the missing seed in the garden soil patch, watch the shoot, leaves, stem, and fairytale blossom grow, and receive **Mallow's Secret Garden Postcard** (flippable & downloadable), a **Secret Botanical Stamp**, and access to the **Hidden Garden Journal**.
5. **Secret Discoveries** — Tip Mallow's knitted berry hat for a secret whisper, inspect the hidden rural mailbox tucked behind the spotted mushroom, and unlock the Keeper's Hidden Garden Journal.
6. **Interactive 3D Miniature Village (`Three.js`)** — Walk Mallow through a procedural 3D storybook meadow to gather 5 lost letters and deliver them to Barnaby Bear's Wooden Post Office.
7. **Post Office Art Studio** — Optional server-side studio drawer supporting high-resolution postcard generation (`gemini-3-pro-image-preview` with `1K`, `2K`, `4K` resolution controls) and photo-to-video animation (`gemini-omni-1.2-flash` via the Gemini Interactions API with `16:9` and `9:16` aspect ratios).

---

## Technology Stack

- **Server & Genuine HTTP 404 Engine:** Express (`server.ts`) running on Node.js (`tsx`) with Vite middleware in development and static `dist/` serving in production
- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Lucide Icons
- **3D Miniature Meadow:** Three.js (`WebGLRenderer`, `RoomEnvironment` PBR reflections, composite procedural models, `InstancedMesh` foliage, software-WebGL pacing)
- **Testing:** Built-in `node:test` + `tsx --test` unit tests for routing classification, path-length distance profiling, seed ritual state machine, and 3D village physics
- **AI Studio Endpoints (Optional, Server-Side):** `@google/genai` SDK (`gemini-3-pro-image-preview` and `gemini-omni-1.2-flash`)

---

## Local Setup Instructions

```bash
# 1. Install dependencies
npm install

# 2. Run unit tests
npx tsx --test src/utils/routing.test.ts src/utils/seedRitual.test.ts src/game/villageGameLogic.test.ts

# 3. Start the Express + Vite server on port 3000
npm run dev

# 4. Build and run in production mode
npm run build
npm start
```

Open `http://localhost:3000` for the Village Homepage (`200 OK`), or visit any missing path such as `http://localhost:3000/this-page-does-not-exist` or `http://localhost:3000/garden/flowers/missing-page` to experience the custom `404 Not Found` storybook.

---

## File Structure

```text
/
├── server.ts                              # Express HTTP server enforcing genuine 404 (GET & HEAD) + API routes
├── index.html                             # HTML shell with Fraunces, Plus Jakarta Sans & Caveat fonts
├── src/
│   ├── App.tsx                            # Root route selector (consumes server bootstrap, never redirects 404s)
│   ├── index.css                          # Exact storybook color palette, paper grain, reduced-motion styles
│   ├── assets/
│   │   ├── artwork.ts                     # Client manifest for generated watercolor plates
│   │   └── images/                        # Generated watercolor storybook plates (copied into dist/ on build)
│   ├── components/
│   │   ├── Header.tsx                     # Editorial brand mark, village subtitle & navigation for Village Home
│   │   ├── LostAndFoundHeader.tsx         # Hand-painted 404 Lost & Found signboard adapting to missing path length
│   │   ├── HeroVillageScene.tsx           # Village plate, Mallow, hidden mushroom mailbox, 404 stamp & label
│   │   ├── HelpfulNavigation.tsx          # Take me home, safe Go back, URL signpost & 3-language escape toggle
│   │   ├── LostSeedExperience.tsx         # 5-step sealed letter -> seed -> soil -> bloom -> postcard ritual
│   │   ├── SecretDiscovery.tsx            # Hat whisper, mushroom mailbox note, discovery tracker & Journal modal
│   │   ├── NotFoundExperience.tsx         # Composes the complete 404 storybook experience
│   │   ├── VillageHome.tsx                # Real HTTP 200 Homepage with live 404 doorways
│   │   ├── ThreeVillageGame.tsx           # Interactive Three.js 3D miniature village & mail-run mini-game
│   │   ├── PostOfficeStudio.tsx           # 1K/2K/4K image generator & 16:9/9:16 photo-to-video studio modal
│   │   └── artwork/
│   │       ├── MallowCharacter.tsx        # Original hand-inked SVG Mallow mouse with clickable berry hat
│   │       ├── PostalStamp.tsx            # Serrated 404 stamp + unlockable Secret Botanical Stamp
│   │       └── AddressLabel.tsx           # Handwritten kraft luggage tag displaying the real missing URL
│   ├── utils/
│   │   ├── routing.ts                     # Route classifier, parcel formatter, path-length distance & wayfinding
│   │   ├── routing.test.ts                # Unit tests for 200/404 classification, distance profile & wayfinding
│   │   ├── seedRitual.ts                  # Pure state machine for the 5-step Lost Seed ritual & secrets
│   │   └── seedRitual.test.ts             # Unit tests for seed ritual & discovery counting
│   └── game/
│       ├── villageGameLogic.ts            # Pure 3D meadow terrain height, collisions, pickups & delivery math
│       └── villageGameLogic.test.ts       # Unit tests for 3D village physics & win condition
```

---

## HTTP 404 Verification Instructions

Verify genuine server-side HTTP status codes (both `GET` and `HEAD`) without redirects:

```bash
# Homepage returns HTTP 200
curl -s -o /dev/null -w "GET / -> %{http_code}\n" http://localhost:3000/
curl -I -s http://localhost:3000/ | head -n 1

# Top-level unknown path returns HTTP 404 (no 301/302 redirect)
curl -s -o /dev/null -w "GET /this-page-does-not-exist -> %{http_code}\n" http://localhost:3000/this-page-does-not-exist
curl -I -s http://localhost:3000/this-page-does-not-exist | head -n 1

# Nested unknown path returns HTTP 404
curl -s -o /dev/null -w "GET /garden/flowers/missing-page -> %{http_code}\n" http://localhost:3000/garden/flowers/missing-page
curl -I -s http://localhost:3000/garden/flowers/missing-page | head -n 1
```

---

## Deployment Instructions & Hosting Notes

This project uses a Node.js Express server (`server.ts`) so HTTP status codes are strictly server-controlled:

- **Build command:** `npm run build`
- **Start command:** `npm start` (runs `NODE_ENV=production tsx server.ts` on `process.env.PORT || 3000`)
- **Cloud Run / Render / Railway / Fly.io / Node Hosts:** Works out of the box and preserves genuine HTTP `404` status codes for all unknown routes while serving static assets from `dist/` with HTTP `200`.
- **Important for Static-Only Hosts (e.g., Netlify/Vercel static SPA):** Do **not** deploy with a generic `/* -> /index.html 200` SPA rewrite rule, as that would mask 404 responses with HTTP `200`. Deploy the Node.js `server.ts` entrypoint directly (or configure a host-level 404 edge function) and re-verify with `curl -I` on the deployed URL.

---

## AI Tool Disclosure & Asset Credits

- **Original Vector & Procedural Artwork:** Mallow the mouse character (`MallowCharacter.tsx`), perforated postal stamps (`PostalStamp.tsx`), handwritten luggage tag (`AddressLabel.tsx`), animated envelope & growing seed botanical sequence (`LostSeedExperience.tsx`), and all 3D procedural cottages, mushrooms, trees, and Mallow meshes (`ThreeVillageGame.tsx`) were authored directly in code (SVG & Three.js).
- **Generated Watercolor Plates:** Four cohesive storybook watercolor backdrop plates stored under `src/assets/images/` were generated via Google AI Studio image generation tools specifically for this project's original world.
- **Fonts & Icons:** Google Fonts (`Fraunces`, `Plus Jakarta Sans`, `Caveat`) and `lucide-react` UI affordance icons.
