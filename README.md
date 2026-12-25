<div align="center">

# 🏛️ CEG — Anna University Virtual Campus (3D Digital Twin)

**Walk through Guindy’s living heritage — right inside your web browser.**

An open-source, zero-backend, WebGL-powered **3D Digital Twin** built with **Vite, TypeScript, and Three.js**, created as the foundation for bringing **College of Engineering, Guindy (CEG) & Anna University** into the virtual world.

[![Built with Three.js](https://img.shields.io/badge/Three.js-0.169-0284c7?style=flat-square&logo=threedotjs)](https://threejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.5-3178c6?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-5.4-646cff?style=flat-square&logo=vite)](https://vitejs.dev/)
[![GitHub Pages Live](https://img.shields.io/badge/Live%20Site-CEG%20Red%20Building-b91c1c?style=flat-square&logo=github)](https://25sniper.github.io/CEG/)
[![Campus Demo](https://img.shields.io/badge/Demo-Multi--Quad%20Campus-10b981?style=flat-square&logo=github)](https://25sniper.github.io/CEG/demo/)
[![PRs Welcome](https://img.shields.io/badge/Contributors-Welcome-f59e0b?style=flat-square)](#-call-for-contributors-bring-anna-university-to-life)

**🔗 Live Deployments:** [**`CEG/` — Iconic CEG Red Building (Main Site)**](https://25sniper.github.io/CEG/) · [**`CEG/demo/` — Multi-Quad Campus Digital Twin Demo**](https://25sniper.github.io/CEG/demo/)

</div>

---

## ✨ Why Bring Anna University (CEG) Into the Virtual World?

Founded in **1794**, the **College of Engineering, Guindy (CEG)** — the historic heart of **Anna University** in Chennai — is more than brick, stone, and classrooms. It is centuries of engineering legacy, shaded Guindy avenues lined with spotted deer, late-night symposium prep before *Kurukshetra* and *Techofes*, the iconic **Red Building Clocktower**, **Vivekananda Auditorium**, and unforgettable quad hangouts.

Yet most people can only experience campus life if they are physically in Guindy. **This project aims to change that:**

- 🌍 **Global Access for Alumni, Freshers & Guests**: Let alumni revisit the plaza from anywhere in the world, help incoming students orient themselves before Day 1, and host virtual *Kurukshetra* / *Techofes* showcases.
- 🏛️ **Living Architectural Preservation**: Capture CEG and Anna University landmarks in interactive 3D — from heritage facades and clocktowers to robotics labs, galleries, and green quadrangles.
- ⚡ **Zero Installs, Instant Browser Exploration**: Runs 100% client-side in WebGL (even hosted statically on **GitHub Pages**) — click a link, hit **Enter Campus**, and fly anywhere at smooth framerates.
- 🤝 **Built for Open Student Collaboration**: Clean modular TypeScript architecture paired with CC0 3D models and PBR materials makes it effortless for 3D artists, web developers, and photographers to contribute piece by piece.

---

## 📸 Visual Preview (Current Digital Twin Foundation)

| Central Plaza, Glass CS Hall & 1M GPU Fountain | Sunset Aerial & Working Clocktower |
|:---:|:---:|
| ![Central Plaza & 1M Particle Fountain](docs/screenshots/plaza-fountain.png) | ![Golden Sunset Aerial View](docs/screenshots/sunset-aerial.png) |

| `[6]` Zen Koi Lagoon & Wildlife Sanctuary | `[7]` Aero-Robotics Spaceport | `[9]` Paleontology Park & Conservatory |
|:---:|:---:|:---:|
| ![NE Zen Koi Lagoon & Wildlife](docs/screenshots/koi-lagoon.png) | ![NW Aero-Robotics Spaceport](docs/screenshots/spaceport.png) | ![SW Dino Park & Glass Conservatory](docs/screenshots/dino-conservatory.png) |

---

## 🏗️ What’s Already Built & Working

The repository hosts two complementary WebGL experiences built from a single Vite bundle in [`prototype/`](prototype/):

### 0. Main Site (`https://25sniper.github.io/CEG/`) — Standalone CEG Red Building
- **Iconic Indo-Saracenic Heritage Landmark**: Procedural PBR reconstruction of CEG’s signature Red Building (`CEGRedBuildingReconstructor`) featuring brick colonnades, arched verandas, limestone cornice bands, Mangalorean terracotta hip roofs, forecourt drive, and palm grove.
- **Live Animated Clocktower**: 4-sided clocktower dial with live synchronized hour/minute/second hands (`window.__CAMPUS_PERF__` telemetry built in).
- **Interactive Controls & Presets**: Instant load directly into 3D with `OrbitControls` + `WASD`/Arrow flight glide, **9 curated camera presets** (`Front Plaza`, `Clocktower`, `Arch Corridor`, `Inner Courtyard`, `Aerial Drone`, etc.), **Day / Sunset / Night** lighting switcher, **Classic / Tamil + EN** facade signboard toggle, and click-to-inspect structural wing details.

### Full Multi-Quad Campus Digital Twin Demo (`https://25sniper.github.io/CEG/demo/`)

The interactive sandbox at [`/demo/`](https://25sniper.github.io/CEG/demo/) expands outward into a multi-quad campus playground with curated PBR textures, 2K HDRI sky reflections, Draco-compressed meshes, animated characters/wildlife, and interactive controls:

### 1. Core Architectural Halls (World-Space PBR + Detailed Interiors)
- **`[2]` Computer Science & Engineering Hall (North)** — Modern glass curtain-wall & steel atrium (`Facade023A` PBR with night-emissive windows), tension-strutted entrance canopy, pitched skylight, rooftop solar panels & antennas, interior server racks/workstations, dynamic display banner, and animated robotics mascots (`George` & `Leela`).
- **`[3]` Arts & Humanities Pavilion (East)** — Stepped travertine plinth (`Tiles139`), fluted column portico with gabled terracotta roof (`clay_roof_tiles_02`), skylight cupola, gallery chandelier & music lounge, and an outdoor bronze equestrian sculpture.
- **`[4]` Science & Innovation Lab (West)** — Architectural concrete (`Concrete048`) & cobalt exoskeleton wings, cantilevered observation sky-deck with diagonal V-struts, interior containment pods, rooftop greenhouse monitor, and an animated outdoor `Triceratops` bio-exhibit.
- **`[5]` Administration Center & Clocktower (South)** — Collegiate red brick (`Bricks097`) & marble string courses (`Marble012`), vaulted portico staircase, interior grandfather clock & chandelier, open lantern belfry cupola with bell, and **live rotating 3D clock hands synced to local wall-clock time** on all four faces.

### 2. Centennial Plaza, 1M-Particle Fountain & 4 Living Scenery Quads
- **`[1]` Centennial Plaza & Analytical GPU Fountain**:
  - **1,000,000-droplet curved Bellagio fountain** simulated cleanly on the GPU via an analytical GLSL vertex shader (`exp(-k·t)` air drag + gravity) with zero per-frame CPU particle bottlenecks.
  - Swimming animated **Koi & Goldfish**, curved amphitheater seating, Artisan Coffee Terrace, lucky cat statue, heritage streetlamps, and strolling/jogging visitors.
- **`[6]` NE Quad — Zen Koi Sanctuary & Wildlife Grove**: Arched wooden bridge over a Koi & lilypad lagoon, lakeside gazebo, stone firepit, willow/birch grove, and animated grazing/roaming `Deer`, `Stag`, `Fox`, and `ShibaInu` (inspired by Guindy’s famous campus deer!).
- **`[7]` NW Quad — Aero-Robotics Spaceport**: Landing pad with hovering `Spitfire` craft, space modules, lander, rover, solar array, hangar, and robot engineer.
- **`[8]` SE Quad — Autumn Sculpture Plaza & Market**: Paved terrace beneath autumn foliage with student stalls, picnic tables, sculptural centerpiece, and animated visitors.
- **`[9]` SW Quad — Paleontology Park & Botanical Conservatory**: Draco-compressed translucent geodesic glass conservatory housing botanicals, guarded by animated `Trex`, `Triceratops`, and `Stegosaurus`.
- **Living Ring Boulevard & Surrounding Skyline**: Animated campus shuttle/delivery/fleet vehicles cruising a paved 65m perimeter loop, framed by university district skyline buildings and woodland trees.

### 3. Atmosphere, Lighting & Controls
- **2K HDRI Environment Reflections** (`kloofendal_43d_clear_puresky_2k.hdr`) + **3 Live Lighting Presets**: `☀ Day`, `🌅 Sunset` (golden hour), and `🌙 Night` (glowing facade windows, clock dials, and streetlamps) + ambient snowfall.
- **6-DOF Ghost Flight Navigation**: Smooth damped flight with Pointer Lock mouse look and zero-collision wall clipping so you can fly inside buildings and inspect every floor.
- **Built-in Telemetry HUD**: Live FPS, draw calls, triangle count, frame time, and spatial zone badge (`window.__CAMPUS_PERF__`, `window.__CAMPUS_CAMERA__`).

---

## 📣 Call for Contributors: Bring Anna University to Life!

Right now, this digital twin establishes the **interactive 3D engine, PBR material pipeline, animated crowd/wildlife system, and quad architecture**. Now we want **CEGians, Anna University students, faculty, alumni, and open-source creators** to transform it into a faithful, thriving virtual **CEG / Anna University Guindy Campus**!

### 🎯 Priority Roadmap — Where You Can Jump In

#### 🏛️ 1. 3D Artists, Architects & Blender Creators
Help replace generic template structures with iconic **CEG & Anna University landmarks** (exported as lightweight `.glb` / `.gltf` with baked or 512px/1K PBR textures):
- **The Iconic CEG Red Building & Clocktower** (refine the standalone `CEG/` Red Building with closer Indo-Saracenic ornamental arches, interior halls, and courtyard gardens)
- **Vivekananda Auditorium (Vivek Audi)** & **Tagore Auditorium**
- **Academic Departments**: DoCSE, ECE, EEE, Mechanical, Civil, IT, IST, Mining, Printing, **AC Tech**, and **SAP (School of Architecture & Planning)**
- **Campus Life Landmarks**: **CEG Main Gate**, **Knowledge Park**, **Central Library**, **CEG Canteen / Nescafé**, **Hostel Blocks**, **Sports Grounds**, and **Anna University Crest/Signage**

#### 💻 2. Three.js, TypeScript & WebGL Engineers
- **Real Guindy Campus Layout & GIS Alignment**: Map real relative coordinates, roads (Sardar Patel Road edge, internal campus roads), and building footprints into `EnvironmentBuilder.ts` and `ZoneManager.ts`.
- **Interactive Info-Nodes & Department Portals**: Add clickable 3D markers inside each department showing real faculty highlights, lab tours, clubs (*ACM*, *CEG Tech Forum*, *Madrasters*, *Leo Club*, *Robotics*), and event posters.
- **Dual Movement Modes**: Add toggleable **Ground Walk Mode** (with collision/stairs) alongside the existing **Ghost Fly Mode**.
- **Multiplayer Presence & Symposium Mode**: Hook up WebRTC / WebSockets so visitors can see fellow students exploring campus live or host virtual project expos for **Kurukshetra** and **Techofes**.
- **Interactive Campus Map / Minimap**: Add a toggleable 2D Guindy campus map with click-to-teleport pins.

#### 🔊 3. Shader, Audio & Atmosphere Designers
- **Guindy Ambient Soundscapes**: Spatial Web Audio for fountain water, breeze through Guindy trees, birdsong, and hourly **Red Building Clocktower chimes**.
- **Weather & Seasonal Switcher**: Sunny Chennai daylight, monsoon rain showers, evening golden hour, and festive *Techofes* night lighting with lanterns.

#### 📸 4. Campus Photographers, Historians & Content Curators
Not a coder or 3D artist? You are just as valuable!
- Upload reference photos, building dimensions, facade color palettes, and courtyard details as GitHub Issues so 3D modelers can build accurately.
- Write department histories, club showcases, and campus Easter eggs for interactive info cards.

---

## 🚀 Quick Start (Run Locally in 60 Seconds)

### Prerequisites
- **Node.js 18+** (or Node.js 20 LTS) and `npm`

### Run Development Server
```bash
git clone https://github.com/25sniper/CEG.git
cd CEG/prototype
npm install
npm run dev
```
Open:
- **[http://localhost:5173/](http://localhost:5173/)** — Standalone **CEG Red Building** viewer (`CEG/`).
- **[http://localhost:5173/demo/](http://localhost:5173/demo/)** — Full **Multi-Quad Campus Digital Twin Demo** (`CEG/demo/`) and click **Enter Campus**.

### Build & Verify
```bash
cd prototype
npm run build                                    # TypeScript check + Vite production bundle (dist/)
npx vitest run tests/unit/M1Implementation.test.ts  # Core scene, batching, zone & controls tests
```

---

## 🎮 Controls & Shortcuts

### Main Site (`CEG/` — Red Building Viewer)
| Input | Action |
|---|---|
| `Left Drag` / `Scroll` / `Right Drag` | Orbit, zoom, and pan around the Red Building |
| `W` `A` `S` `D` / `Arrow Keys` / `Q` `E` | Free-glide horizontally and vertically |
| `Click Building Part` | Inspect structural metadata (clocktower, porticos, courtyard, wings) |
| Bottom Camera Strip | Smoothly fly between 9 architectural presets |
| Top Lighting & Sign Buttons | Switch `Day` / `Sunset` / `Night` & `Classic` / `Tamil + EN` crest |

### Campus Demo (`CEG/demo/` — Multi-Quad Digital Twin)
| Input | Action |
|---|---|
| `Click Viewport` | Lock mouse cursor for free look (`ESC` to release) |
| `W` `A` `S` `D` / `Arrow Keys` | Move horizontally along camera heading |
| `Space` | Ascend |
| `Shift` / `C` / `Q` | Descend |
| `Right Shift` | Sprint flight speed |
| `1` – `5` | Quick Jump to `[1] Plaza`, `[2] CS Hall`, `[3] Arts`, `[4] Science`, `[5] Admin` |
| `6` – `9` | Quick Jump to `[6] Koi Lagoon`, `[7] Spaceport`, `[8] Market`, `[9] Dino Park` |
| HUD Buttons (`☀ Day` / `🌅 Sunset` / `🌙 Night`) | Switch HDRI / dynamic lighting preset |

---

## 🗂️ Repository Structure

```text
CEG/
├── .github/workflows/deploy.yml       # Auto-builds & deploys prototype/dist to GitHub Pages
├── docs/screenshots/                  # Visual showcase captures
├── PROJECT.md                         # Architecture & spatial coordinate contracts
├── package.json                       # Convenience workspace scripts
└── prototype/                         # Core Vite + TypeScript + Three.js application
    ├── index.html                     # Main domain (CEG/): standalone Red Building viewer
    ├── demo/
    │   └── index.html                 # Demo subpath (CEG/demo/): multi-quad Campus Digital Twin
    ├── vite.config.ts                 # Multi-page build (base: './') for static / GitHub Pages
    ├── public/
    │   ├── assets/
    │   │   ├── hdri/                  # 2K Poly Haven sky environment map
    │   │   ├── pbr/                   # 512px CC0 PBR sets (+ ceg_red/ architectural textures)
    │   │   └── models/                # Curated GLB/GLTF models (Poly Haven, Quaternius, Kenney, KayKit)
    │   └── draco/                     # Three.js Draco WASM decoders
    ├── src/
    │   ├── red-building-main.ts       # Main Red Building entry (Orbit + WASD + presets + clock)
    │   ├── red-building-demo/         # Procedural CEGRedBuildingReconstructor & camera presets
    │   ├── main.ts                    # Campus Demo orchestrator, telemetry, teleports, lighting
    │   ├── controls/GhostControls.ts  # 6-DOF pointer-lock flight navigation
    │   ├── core/                      # assetUrl subpath resolver, EventBus & PerformanceMonitor
    │   └── scene/
    │       ├── BatchRegistry.ts       # 23-material batching + triplanar world-space UV PBR loader
    │       ├── BuildingBuilder.ts     # Procedural 4-hall architectural geometry
    │       ├── EnvironmentBuilder.ts  # Plaza, stepped fountain, lagoon, ring road curbs, benches
    │       ├── CampusCollectionEnhancer.ts # Staged GLBs, HDRI, clock hands, wildlife, bots, skyline
    │       ├── CampusScene.ts         # Renderer, lighting, GPU 1M fountain shader, weather
    │       └── ZoneManager.ts         # Spatial AABB zone tracker
    └── tests/                         # Unit, integration & Playwright E2E test suites
```

---

## 🌐 Deploying to GitHub Pages

This repository includes [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml), which automatically builds `prototype/dist/` and deploys to GitHub Pages on every push to `main` or `master`.

To enable it on your fork or main repository:
1. Open **Settings → Pages** on GitHub.
2. Under **Build and deployment → Source**, choose **GitHub Actions**.
3. Your live site will publish automatically with two routes:
   - **`https://25sniper.github.io/CEG/`** — Standalone CEG Red Building
   - **`https://25sniper.github.io/CEG/demo/`** — Full Multi-Quad Campus Digital Twin Demo

---

## 🤝 How to Contribute

1. **Fork** this repository (`https://github.com/25sniper/CEG`) and create a feature branch:
   ```bash
   git checkout -b feat/ceg-red-building
   ```
2. Make your improvements inside `prototype/` (keep staged models lightweight — ideally `< 2–3 MB` `.glb` with `512px`–`1K` textures — and place models flush via `placeAsset()`).
3. Verify your build and core tests pass cleanly:
   ```bash
   cd prototype
   npx vitest run tests/unit/M1Implementation.test.ts
   npm run build
   ```
4. Open a **Pull Request** with a short description and a screenshot/clip of your addition in the 3D scene!

> **Tip for first-time contributors**: Look at the open opportunities in the [Priority Roadmap](#-priority-roadmap--where-you-can-jump-in) — even adding a single landmark bench, Guindy sign board, CEG Gate model, or department modal card makes a huge difference!

---

## 🎨 Asset Credits (CC0 / Permissive Open Licenses)

All 3D models, PBR surfaces, and HDRI lighting included in `prototype/public/assets/` come from generous open-license creators:
- **Poly Haven** (`CC0 1.0`) — 2K Sky HDRI, photogrammetry props & PBR textures
- **ambientCG** (`CC0 1.0`) — PBR architectural facade, brick, travertine, paving & lawn materials
- **Quaternius** (`CC0 1.0`) — Nature, animated animals, Koi fish, dinosaurs, mechs, spacecraft & skyline buildings
- **Kenney** (`CC0 1.0`) — Vehicles, furniture, space hangar, fountain coping & town details
- **KayKit** (`CC0 1.0`) — City Builder Bits & Space Base Bits
- **J-Ponzo Universal Animation Library** (`CC0 1.0`) — Rigged humanoid visitor animations

---

<div align="center">

**Let’s put College of Engineering, Guindy & Anna University on the virtual map — together.** ⭐ **Star this repo** and open your first PR!

</div>
