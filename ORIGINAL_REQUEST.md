# Original User Request

## Initial Request — 2026-09-17T13:33:39Z

# Teamwork Project Prompt — Launched

> Requested team: teamwork_preview (small, focused team)

**Project description**: A small‑scale interactive 3D web prototype that showcases a simplified digital twin of a university campus. Users can navigate a minimal 3D scene (a few buildings and a plaza), view info‑nodes with department details, and see a live chat panel for real‑time text communication. The prototype runs entirely in the browser with no backend beyond static assets.

Working directory: c:/Users/sunil/Documents/antigravity/hopeful-darwin/prototype

## Requirements

### R1. Minimal 3D scene
- Render a simple campus layout with at least two buildings and a central open area using Three.js (or React‑Three‑Fiber) and TypeScript.
- Implement first‑person “ghost” navigation (WASD + mouse look) with the ability to fly/clip through designated zones.

### R2. Interactive info‑nodes
- Place clickable markers inside each building that open a modal displaying text and an image about the department.

### R3. Real‑time text chat
- Provide a lightweight chat widget that allows users in the same scene to exchange messages (using a mock WebSocket server or local broadcast for the prototype).

## Acceptance Criteria
- The prototype loads in under 10 seconds on a standard 4 GB laptop over a 4G connection.
- Users can navigate the scene smoothly at ≥30 FPS.
- Clicking an info‑node opens the correct department modal.
- Chat messages appear in real time for all participants in the same browser session.
