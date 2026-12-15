# AnimosCop — Animos Editor Replica

A replica of the [animos.app](https://animos.app/editor) 3D showcase animation editor, built with:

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

## Project structure

```
app/            # layout, page, global styles
components/     # Editor shell, Header, Sidebar, Viewport, ShowcaseScene, SettingsPanel, Timeline
lib/store.ts    # zustand store: settings, templates, keyframes, media slots, playback
```