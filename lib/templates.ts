export const CATEGORIES = [
  'All',
  'Orbits & Rings',
  'Carousels & Wheels',
  'Coverflow & Focus',
  'Stacks & Cascades',
  'Grids & Mosaics',
  'Streams & Reels',
  'Globes & 3D',
] as const;

export type Category = (typeof CATEGORIES)[number];

export interface TemplateDef {
  id: string;
  name: string;
  category: Exclude<Category, 'All'>;
  icon: string;
}

export const TEMPLATES: TemplateDef[] = [
  { id: 'bloom-belt-fold', name: 'Bloom belt Fold', category: 'Orbits & Rings', icon: '🌸' },
  { id: 'bloom-belt', name: 'Bloom belt', category: 'Orbits & Rings', icon: '🌼' },
  { id: 'card-globe', name: 'Card Globe', category: 'Globes & 3D', icon: '🌐' },
  { id: 'card-toss', name: 'Card Toss', category: 'Stacks & Cascades', icon: '🃏' },
  { id: 'card-totem', name: 'Card totem', category: 'Streams & Reels', icon: '🗿' },
  { id: 'card-tunnel', name: 'Card tunnel', category: 'Globes & 3D', icon: '🚇' },
  { id: 'carousel-flow', name: 'Carousel Flow', category: 'Carousels & Wheels', icon: '🎠' },
  { id: 'cascade-deck', name: 'Cascade Deck', category: 'Stacks & Cascades', icon: '🗂️' },
  { id: 'cascade-drop', name: 'Cascade Drop', category: 'Stacks & Cascades', icon: '💧' },
  { id: 'collage-reel', name: 'Collage reel', category: 'Streams & Reels', icon: '🎞️' },
  { id: 'cover-ring-vertical', name: 'Cover Ring Vertical', category: 'Orbits & Rings', icon: '⭕' },
  { id: 'cover-ring', name: 'Cover Ring', category: 'Orbits & Rings', icon: '💫' },
  { id: 'coverflow-vertical', name: 'Coverflow Vertical', category: 'Coverflow & Focus', icon: '↕️' },
  { id: 'coverflow', name: 'Coverflow', category: 'Coverflow & Focus', icon: '↔️' },
  { id: 'deck-peel', name: 'Deck Peel', category: 'Stacks & Cascades', icon: '📄' },
  { id: 'depth-stack-scroll', name: 'Depth Stack Scroll', category: 'Stacks & Cascades', icon: '📚' },
  { id: 'diagonal-carousel', name: 'Diagonal Carousel', category: 'Carousels & Wheels', icon: '📐' },
  { id: 'fan-shuffle', name: 'Fan Shuffle', category: 'Stacks & Cascades', icon: '🪭' },
  { id: 'film-strip', name: 'Film Strip', category: 'Streams & Reels', icon: '🎬' },
  { id: 'flyby-rolodex', name: 'Flyby rolodex', category: 'Carousels & Wheels', icon: '📇' },
  { id: 'focus-orbit', name: 'Focus Orbit', category: 'Coverflow & Focus', icon: '🎯' },
  { id: 'focus-shift', name: 'Focus Shift', category: 'Coverflow & Focus', icon: '🔀' },
  { id: 'focus-slider', name: 'Focus Slider', category: 'Coverflow & Focus', icon: '🎚️' },
  { id: 'grid-dive', name: 'Grid dive', category: 'Grids & Mosaics', icon: '🤿' },
  { id: 'grid-zoom', name: 'Grid Zoom', category: 'Grids & Mosaics', icon: '🔍' },
  { id: 'hero-reel', name: 'Hero Reel', category: 'Streams & Reels', icon: '⭐' },
  { id: 'image-trial', name: 'Image Trial', category: 'Streams & Reels', icon: '✨' },
  { id: 'iso-cascade', name: 'ISO Cascade', category: 'Stacks & Cascades', icon: '🧊' },
  { id: 'iso-focus', name: 'ISO Focus', category: 'Coverflow & Focus', icon: '💎' },
  { id: 'iso-orbit', name: 'ISO Orbit-', category: 'Orbits & Rings', icon: '🔷' },
  { id: 'lens-orbit-a', name: 'Lens Orbit A', category: 'Orbits & Rings', icon: '🔭' },
  { id: 'lens-orbit-b', name: 'Lens Orbit B', category: 'Orbits & Rings', icon: '📷' },
  { id: 'lens-orbit-c', name: 'Lens Orbit C', category: 'Orbits & Rings', icon: '🎥' },
  { id: 'mosaic-marque', name: 'Mosaic Marque', category: 'Grids & Mosaics', icon: '🧱' },
  { id: 'mosaic-wipe', name: 'Mosaic Wipe', category: 'Grids & Mosaics', icon: '🪟' },
  { id: 'orbit-bloom', name: 'Orbit Bloom', category: 'Orbits & Rings', icon: '🌺' },
  { id: 'orbit-carousel', name: 'Orbit Carousel', category: 'Carousels & Wheels', icon: '🛸' },
  { id: 'orbit-globe', name: 'Orbit Globe', category: 'Globes & 3D', icon: '🪐' },
  { id: 'orbit-showcase', name: 'Orbit showcase', category: 'Orbits & Rings', icon: '🏆' },
  { id: 'photo-orbit', name: 'Photo Orbit', category: 'Orbits & Rings', icon: '🖼️' },
  { id: 'pop-parade-a', name: 'Pop Parade A', category: 'Streams & Reels', icon: '🎉' },
  { id: 'pop-parade-b', name: 'Pop Parade B', category: 'Streams & Reels', icon: '🎊' },
  { id: 'position-dance', name: 'Position Dance', category: 'Grids & Mosaics', icon: '💃' },
  { id: 'poster-bust', name: 'Poster Bust', category: 'Coverflow & Focus', icon: '💥' },
  { id: 'rolodex', name: 'Rolodex', category: 'Carousels & Wheels', icon: '🗃️' },
  { id: 'scatter-dial', name: 'Scatter Dial', category: 'Carousels & Wheels', icon: '🧭' },
  { id: 'showcase-screen', name: 'Showcase Screen', category: 'Coverflow & Focus', icon: '🖥️' },
  { id: 'sphere-cascade', name: 'Sphere Cascade', category: 'Globes & 3D', icon: '🔮' },
  { id: 'sphere-wall', name: 'Sphere Wall', category: 'Globes & 3D', icon: '🪩' },
  { id: 'spiral-stream', name: 'Spiral Stream', category: 'Streams & Reels', icon: '🌀' },
  { id: 'spread-columns', name: 'Spread Columns', category: 'Grids & Mosaics', icon: '🏛️' },
  { id: 'spread-rows', name: 'Spread Rows', category: 'Grids & Mosaics', icon: '📊' },
  { id: 'stack-slide', name: 'Stack Slide', category: 'Stacks & Cascades', icon: '🃏' },
  { id: 'sweep-ring', name: 'Sweep Ring', category: 'Orbits & Rings', icon: '💍' },
  { id: 'totem-wall', name: 'Totem wall', category: 'Grids & Mosaics', icon: '🧱' },
  { id: 'triple-scene-a', name: 'Triple Scene A', category: 'Coverflow & Focus', icon: '3️⃣' },
  { id: 'triple-scene-b', name: 'Triple Scene B', category: 'Coverflow & Focus', icon: '🎭' },
  { id: 'vortex-spin', name: 'Vortex Spin', category: 'Globes & 3D', icon: '🌪️' },
  { id: 'wheel-carousel', name: 'Wheel Carousel', category: 'Carousels & Wheels', icon: '🎡' },
  { id: 'wheel-spin-bottom', name: 'Wheel Spin bottom', category: 'Carousels & Wheels', icon: '⚙️' },
  { id: 'wheel-spin', name: 'Wheel Spin', category: 'Carousels & Wheels', icon: '🛞' },
];

export const TEMPLATE_COUNT = TEMPLATES.length;

export function getTemplate(id: string): TemplateDef | undefined {
  return TEMPLATES.find((t) => t.id === id);
}