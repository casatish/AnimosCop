# AnimosCop — Animos Editor Replica


- **Next.js 14** (App Router, TypeScript)
- **React 18**
- **three.js** via **@react-three/fiber** + **@react-three/drei**
- **zustand** for editor state

## Features

- **Editor layout** — header (project name, tabs, Export), templates sidebar, 3D viewport, settings panel, keyframe timeline
- **3D viewport** — animated showcase of rounded cards arranged in rings, walls, grids and stacks; play/pause, timecode, loop duration (5–30 s)
- **Templates** — Showcase Stream, Sphere Wall, Card Globe, Grid Reveal, Cascade Drop, Iso Orbit, etc., each with a distinct 3D layout
- **Settings** — colour mode (gradient/colour/image), padding, corner radius, ring tilt/opening/size, card size, back fade, perspective, card ratio, shadow, glass edges
- **Media slots** — 12 image slots with click-upload and drag & drop (max 5 MB); images map onto cards in 3D
- **Keyframes** — click the ◇ next to any slider to add a keyframe at the playhead; timeline shows tracks, diamonds and a moving playhead; click a diamond to remove it

## Run

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

## Build

```bash
npm install
npm run build
npm run start
```

## Deploy to GitHub Pages

The workflow builds a static export into `out/` and deploys it to GitHub Pages
when changes are pushed to `main` or the workflow is run manually. Pull
requests targeting `main` are build-checked without deployment. In the
repository's **Settings → Pages**, set the build and deployment source to
**GitHub Actions**.

## Project structure

```
app/            # layout, page, global styles
components/     # Editor shell, Header, Sidebar, Viewport, ShowcaseScene, SettingsPanel, Timeline
lib/store.ts    # zustand store: settings, templates, keyframes, media slots, playback
```