import type { Object3D } from 'three';
import { TAU, clamp, easeInOutCubic, lerp, smoothstep } from '@/lib/math';

export interface PoseParams {
  templateId: string;
  t: number;
  baseScale: number;
  R: number;
  gX: number;
  gY: number;
  gZ: number;
  organicFloat: boolean;
  cardScaleX: number;
  cardScaleY: number;
}

/**
 * The full choreography switch — all 61 template animations, verbatim.
 * Cards are THREE.Object3D groups positioned in world space each frame.
 */
export function updateTemplatePose(cards: Object3D[], p: PoseParams): void {
  const { templateId, gX, gY, gZ } = p;
  let { t } = p;
  const N = cards.length;
  if (N === 0) return;

  const baseScale = p.baseScale;
  const R = p.R;
  const floatAmp = p.organicFloat ? 0.08 : 0;

  // When Layout / Ring Size is 0, collapse all cards cleanly onto the center stack
  // with only the active front card visible so underlying cards never bleed through.
  if (R <= 0.001) {
    const activeIdx = Math.floor(t * N) % N;
    for (let i = 0; i < N; i++) {
      const card = cards[i];
      card.visible = i === activeIdx;
      card.position.set(0, 0, i === activeIdx ? 0.05 : -0.05);
      card.rotation.set(0, 0, 0);
      const s0 = Math.max(0.001, baseScale);
      card.scale.set(s0 * p.cardScaleX, s0 * p.cardScaleY, s0);
    }
    return;
  }

  for (let i = 0; i < N; i++) {
    const card = cards[i];
    card.visible = true;
    const u = i / N;
    const phase = (u + t) % 1;
    const angle = phase * TAU;

    let px = 0, py = 0, pz = 0;
    let rx = 0, ry = 0, rz = 0;
    let s = baseScale;

    switch (templateId) {
      // 1. BLOOM BELT FOLD
      case 'bloom-belt-fold': {
        const bloomR = R * 0.42;
        if (t < 0.55) {
          const lt = t / 0.55;
          const open = smoothstep(0.0, 0.14, lt) * (1 - smoothstep(0.86, 1.0, lt));
          const a = u * TAU + lt * TAU * 1.25;
          const heroWave = Math.pow(Math.max(0, Math.sin(a)), 10);
          px = Math.cos(a) * bloomR * open;
          py = Math.sin(a) * bloomR * open;
          pz = (i - N * 0.5) * 0.02 + heroWave * open * 1.1;
          s = baseScale * (0.95 + heroWave * open * 0.95);
        } else {
          const lt = (t - 0.55) / 0.45;
          const fold = smoothstep(0.76, 1.0, lt);
          const pos = ((u * 1.35 + lt * 1.8) % 1.35) - 0.675;
          const spread = 1 - fold;
          px = pos * R * 1.35 * spread;
          py = -pos * R * 0.85 * spread * (1 - smoothstep(0.55, 0.78, lt));
          pz = -Math.abs(pos) * 0.8 + (1 - Math.abs(pos)) * 0.5;
          s = baseScale * (1.05 - Math.abs(pos) * 0.25);
        }
        break;
      }

      // 2. BLOOM BELT
      case 'bloom-belt': {
        const bloomR = R * 0.44;
        const open = smoothstep(0.0, 0.16, t) * (1 - smoothstep(0.84, 1.0, t));
        const a = u * TAU + t * TAU * 1.5;
        const heroWave = Math.pow(Math.max(0, Math.sin(a)), 12);
        px = Math.cos(a) * bloomR * open;
        py = Math.sin(a) * bloomR * open;
        pz = (i - N * 0.5) * 0.02 + heroWave * open * 1.2;
        s = baseScale * (0.95 + heroWave * open * 1.05);
        break;
      }

      // 3. CARD GLOBE
      case 'card-globe': {
        const globeR = R * 0.56;
        const rows = Math.max(4, Math.round(Math.sqrt(N * 0.75)));
        const rowWeights: { lat: number; w: number }[] = [];
        let totalW = 0;
        for (let r = 0; r < rows; r++) {
          const lat = ((r + 0.5) / rows - 0.5) * Math.PI * 0.86;
          const w = Math.max(0.25, Math.cos(lat));
          rowWeights.push({ lat, w });
          totalW += w;
        }
        let acc = 0;
        let assignedRow = 0;
        let indexInRow = 0;
        let countInRow = 1;
        for (let r = 0; r < rows; r++) {
          const nextAcc = acc + (rowWeights[r].w / totalW) * N;
          const startIdx = Math.round(acc);
          const endIdx = Math.round(nextAcc);
          if (i >= startIdx && (i < endIdx || r === rows - 1)) {
            assignedRow = r;
            indexInRow = i - startIdx;
            countInRow = Math.max(1, endIdx - startIdx);
            break;
          }
          acc = nextAcc;
        }
        const lat = rowWeights[assignedRow].lat;
        const stagger = (assignedRow % 2) * (Math.PI / countInRow);
        const lon = (indexInRow / countInRow) * TAU + stagger + t * TAU;
        px = Math.cos(lat) * Math.sin(lon) * globeR;
        py = Math.sin(lat) * globeR;
        pz = Math.cos(lat) * Math.cos(lon) * globeR;
        card.rotation.order = 'YXZ';
        ry = lon;
        rx = -lat;
        s = baseScale * 0.44;
        break;
      }

      // 4. CARD TOSS
      case 'card-toss': {
        const localT = ((t * N + i) % N) / N;
        const side = i % 2 === 0 ? -1 : 1;
        const arc = Math.sin(localT * Math.PI);
        px = side * (R * 0.28) * Math.sin(localT * Math.PI * 0.85);
        py = -R * 0.72 + arc * (R * 1.05);
        pz = (1 - localT) * 1.2 - 0.6;
        rz = side * (0.14 - localT * 0.24);
        s = baseScale * (0.9 + arc * 0.2);
        break;
      }

      // 5. CARD TOTEM
      case 'card-totem': {
        const span = R * 1.9;
        const yPos = ((u + t) % 1 - 0.5) * span;
        const norm = yPos / (span * 0.5);
        px = 0;
        py = yPos;
        pz = -norm * norm * 0.65;
        rx = norm * 0.14;
        s = baseScale * 1.18;
        break;
      }

      // 6. CARD TUNNEL
      case 'card-tunnel': {
        const perLayer = 4;
        const layers = Math.max(2, Math.ceil(N / perLayer));
        const layerIdx = Math.floor(i / perLayer);
        const wallIdx = i % perLayer;
        const zProg = ((layerIdx / layers) + t) % 1;
        const depth = R * 2.8;
        const halfSpan = R * 0.46;
        pz = -depth + zProg * (depth + 7.5);
        if (wallIdx === 0) { px = -halfSpan; py = 0; ry = Math.PI / 2; }
        else if (wallIdx === 1) { px = halfSpan; py = 0; ry = -Math.PI / 2; }
        else if (wallIdx === 2) { px = 0; py = halfSpan * 0.72; rx = Math.PI / 2; }
        else { px = 0; py = -halfSpan * 0.72; rx = -Math.PI / 2; }
        s = baseScale * 1.25;
        break;
      }

      // 7. CAROUSEL FLOW
      case 'carousel-flow': {
        const step = t * N;
        const idx = Math.floor(step);
        const frac = step - idx;
        const easeFrac = smoothstep(0.15, 0.85, frac);
        let diff = i - (idx + easeFrac);
        while (diff > N / 2) diff -= N;
        while (diff < -N / 2) diff += N;
        px = diff * (R * 0.92);
        pz = -Math.abs(diff) * 0.5;
        s = baseScale * 1.75;
        break;
      }

      // 8. CASCADE DECK
      case 'cascade-deck': {
        const open = smoothstep(0.0, 0.15, t) * (1 - smoothstep(0.85, 1.0, t));
        const flip = Math.cos(t * TAU * 1.5);
        const offset = (u - 0.5) * R * 0.95 * open;
        px = offset * flip;
        py = -offset;
        pz = (i - N * 0.5) * 0.06;
        s = baseScale * 0.82;
        break;
      }

      // 9. CASCADE DROP
      case 'cascade-drop': {
        const slot = (t * N) % N;
        const cur = Math.floor(slot);
        const frac = slot - cur;
        const age = (cur - i + N) % N;
        const tilt = ((i % 5) - 2) * 0.025;
        if (i === cur) {
          const drop = easeInOutCubic(clamp(frac * 1.35, 0, 1));
          py = (1 - drop) * (R * 1.25);
          pz = 0.65;
          rz = tilt * (2 - drop);
        } else {
          py = 0;
          pz = 0.55 - age * 0.05;
          rz = tilt;
        }
        s = baseScale * 1.55;
        break;
      }

      // 10. COLLAGE REEL
      case 'collage-reel': {
        const scatter = (1 - smoothstep(0.03, 0.14, t)) + smoothstep(0.86, 0.97, t);
        const cols = Math.max(3, Math.ceil(Math.sqrt(N)));
        const col = i % cols;
        const row = Math.floor(i / cols);
        const gx = (col - (cols - 1) / 2) * (R * 0.52);
        const gy = ((Math.ceil(N / cols) - 1) / 2 - row) * (R * 0.42);
        if (scatter > 0.02) {
          const dirX = gx >= 0 ? 1 : -1;
          const dirY = gy >= 0 ? 1 : -1;
          const fly = 1 - scatter;
          px = gx + dirX * fly * R * 1.6;
          py = gy + dirY * fly * R * 1.6;
          pz = (i % 3) * 0.15;
          s = baseScale * 0.82;
        } else {
          const reelT = (t - 0.14) / 0.72;
          const step = reelT * N * 1.2;
          const idx = Math.floor(step);
          const frac = step - idx;
          let diff = i - (idx + smoothstep(0.15, 0.85, frac));
          while (diff > N / 2) diff -= N;
          while (diff < -N / 2) diff += N;
          px = 0;
          py = -diff * (R * 1.35);
          pz = 0.4 - Math.abs(diff) * 0.3;
          rz = Math.sin(frac * Math.PI) * 0.09 * (i % 2 === 0 ? 1 : -1);
          s = baseScale * 1.28;
        }
        break;
      }

      // 11. COVER RING VERTICAL
      case 'cover-ring-vertical': {
        const step = t * N;
        const idx = Math.floor(step);
        const frac = smoothstep(0.2, 0.8, step - idx);
        const a = ((i - (idx + frac)) / N) * TAU;
        const rad = R * 0.54;
        px = 0;
        py = -Math.sin(a) * rad;
        pz = Math.cos(a) * rad - rad * 0.35;
        rx = a;
        s = baseScale * 1.15;
        break;
      }

      // 12. COVER RING
      case 'cover-ring': {
        const step = t * N;
        const idx = Math.floor(step);
        const frac = smoothstep(0.2, 0.8, step - idx);
        const a = ((i - (idx + frac)) / N) * TAU;
        const rad = R * 0.62;
        px = Math.sin(a) * rad;
        py = 0;
        pz = Math.cos(a) * rad - rad * 0.35;
        ry = a;
        s = baseScale * 1.22;
        break;
      }

      // 13. COVERFLOW VERTICAL
      case 'coverflow-vertical': {
        const step = t * N;
        const idx = Math.floor(step);
        const frac = smoothstep(0.2, 0.8, step - idx);
        let diff = i - (idx + frac);
        while (diff > N / 2) diff -= N;
        while (diff < -N / 2) diff += N;
        const absD = Math.abs(diff);
        const sign = Math.sign(diff);
        if (absD < 1) {
          py = -diff * (R * 0.44);
          pz = (1 - absD) * 1.6 - 0.4;
          rx = sign * absD * 1.05;
          s = baseScale * (1.25 - absD * 0.35);
        } else {
          py = -(sign * (R * 0.44) + (diff - sign) * (R * 0.16));
          pz = -0.4 - (absD - 1) * 0.25;
          rx = sign * 1.05;
          s = baseScale * 0.9;
        }
        break;
      }

      // 14. COVERFLOW
      case 'coverflow': {
        const step = t * N;
        const idx = Math.floor(step);
        const frac = smoothstep(0.2, 0.8, step - idx);
        let diff = i - (idx + frac);
        while (diff > N / 2) diff -= N;
        while (diff < -N / 2) diff += N;
        const absD = Math.abs(diff);
        const sign = Math.sign(diff);
        if (absD < 1) {
          px = diff * (R * 0.48);
          pz = (1 - absD) * 1.6 - 0.4;
          ry = -sign * absD * 1.08;
          s = baseScale * (1.28 - absD * 0.36);
        } else {
          px = sign * (R * 0.48) + (diff - sign) * (R * 0.16);
          pz = -0.4 - (absD - 1) * 0.25;
          ry = -sign * 1.08;
          s = baseScale * 0.92;
        }
        break;
      }

      // 15. DECK PEEL
      case 'deck-peel': {
        const step = t * N;
        const cur = Math.floor(step);
        const frac = step - cur;
        const rank = (i - cur + N) % N;
        if (rank === 0 && frac > 0.35) {
          const peel = easeInOutCubic((frac - 0.35) / 0.65);
          py = -peel * (R * 1.5);
          pz = 0.8 + peel * 0.4;
          rx = peel * 0.25;
          s = baseScale * 1.25;
        } else {
          const effRank = rank === 0 ? 0 : rank - smoothstep(0.35, 1.0, frac);
          py = Math.min(effRank, 4) * 0.18;
          pz = 0.75 - effRank * 0.12;
          s = baseScale * (1.25 - Math.min(effRank, 4) * 0.04);
        }
        break;
      }

      // 16. DEPTH STACK SCROLL
      case 'depth-stack-scroll': {
        const zProg = (u + t) % 1;
        const laneAngle = i * 2.39996;
        const rad = R * (0.22 + (i % 4) * 0.14);
        px = Math.cos(laneAngle) * rad;
        py = Math.sin(laneAngle) * rad;
        pz = -18 + zProg * 26;
        s = baseScale * (0.45 + zProg * 0.85);
        break;
      }

      // 17. DIAGONAL CAROUSEL
      case 'diagonal-carousel': {
        const span = R * 1.65;
        const pos = ((u + t) % 1 - 0.5) * span;
        const norm = pos / (span * 0.5);
        px = pos * 1.15;
        py = -pos * 0.78;
        pz = (1 - Math.abs(norm)) * 1.3 - 0.4;
        s = baseScale * (1.22 - Math.abs(norm) * 0.32);
        break;
      }

      // 18. FAN SHUFFLE
      case 'fan-shuffle': {
        const span = R * 1.35;
        const pos = ((u + t) % 1 - 0.5) * span;
        const norm = pos / (span * 0.5);
        px = pos * 1.05;
        py = pos * 0.65;
        pz = -norm * 1.2;
        rx = 0.28;
        ry = -0.36;
        rz = 0.14;
        s = baseScale * (1.12 - Math.abs(norm) * 0.18);
        break;
      }

      // 19. FILM STRIP
      case 'film-strip': {
        const span = R * 2.2;
        const xPos = (((1 - u) + t) % 1 - 0.5) * span;
        const norm = xPos / (span * 0.5);
        px = xPos;
        pz = -norm * norm * 0.65;
        ry = -norm * 0.18;
        s = baseScale * 1.12;
        break;
      }

      // 20. FLYBY ROLODEX
      case 'flyby-rolodex': {
        if (t < 0.3) {
          const lt = t / 0.3;
          const conv = smoothstep(0.35, 1.0, lt);
          const a = u * TAU + lt * TAU * 1.2;
          px = Math.cos(a) * R * 0.55 * (1 - conv);
          py = Math.sin(a) * R * 0.45 * (1 - conv);
          pz = (i - N * 0.5) * 0.04;
          s = baseScale * 1.1;
        } else if (t < 0.65) {
          const lt = (t - 0.3) / 0.35;
          const yPos = ((u + lt * 1.6) % 1 - 0.5) * R * 1.8;
          py = yPos;
          pz = 0.2;
          s = baseScale * 1.05;
        } else {
          const lt = (t - 0.65) / 0.35;
          const step = lt * N * 0.6;
          const cur = Math.floor(step);
          const frac = easeInOutCubic(step - cur);
          const rank = (i - cur + N) % N;
          const h = baseScale * 0.55;
          if (rank === 0) {
            const flipA = frac * Math.PI * 0.92;
            py = -h * (1 - Math.cos(flipA));
            pz = 0.6 + Math.sin(flipA) * h;
            rx = flipA;
          } else {
            py = Math.min(rank, 3) * 0.08;
            pz = 0.55 - rank * 0.06;
          }
          s = baseScale * 1.22;
        }
        break;
      }

      // 21. FOCUS ORBIT
      case 'focus-orbit': {
        const morph = smoothstep(0.22, 0.34, t) * (1 - smoothstep(0.84, 0.96, t));
        const ringA = u * TAU + t * TAU * 1.4;
        const ringR = R * 0.52;
        const rxPos = Math.cos(ringA) * ringR;
        const ryPos = Math.sin(ringA) * ringR;

        const stripPos = ((u + t * 2.2) % 1 - 0.5) * R * 2.1;
        const norm = stripPos / (R * 1.05);
        const sxPos = stripPos;
        const szPos = (1 - Math.min(1, Math.abs(norm))) * 2.2;

        px = lerp(rxPos, sxPos, morph);
        py = lerp(ryPos, 0, morph);
        pz = lerp((i - N * 0.5) * 0.02, szPos, morph);
        s = baseScale * lerp(0.58, 1.18 - Math.min(0.4, Math.abs(norm) * 0.35), morph);
        break;
      }

      // 22. FOCUS SHIFT
      case 'focus-shift': {
        const step = t * N;
        const cur = Math.floor(step);
        const frac = smoothstep(0.25, 0.85, step - cur);
        const rank = (i - cur + N) % N;
        const heroX = -R * 0.24;
        const sideX = R * 0.36;
        const slotSpacing = R * 0.34;

        if (rank === 0) {
          // Hero shrinks and moves to bottom of right column
          const targetY = -slotSpacing;
          px = lerp(heroX, sideX, frac);
          py = lerp(0, targetY, frac);
          pz = lerp(0.8, 0.1, frac);
          s = baseScale * lerp(1.55, 0.52, frac);
        } else if (rank === 1) {
          // Top right thumbnail expands into left hero slot
          px = lerp(sideX, heroX, frac);
          py = lerp(slotSpacing, 0, frac);
          pz = lerp(0.2, 0.85, frac);
          s = baseScale * lerp(0.52, 1.55, frac);
        } else {
          const slot = Math.min(rank - 1, 3);
          const nextSlot = Math.max(0, slot - 1);
          px = sideX;
          py = (1 - lerp(slot, nextSlot, frac)) * slotSpacing;
          pz = 0.15 - slot * 0.03;
          s = baseScale * 0.52;
        }
        break;
      }

      // 23. FOCUS SLIDER
      case 'focus-slider': {
        const step = t * N;
        const idx = Math.floor(step);
        const frac = smoothstep(0.25, 0.8, step - idx);
        let diff = i - (idx + frac);
        while (diff > N / 2) diff -= N;
        while (diff < -N / 2) diff += N;
        const absD = Math.abs(diff);
        px = diff * (R * 0.72);
        pz = (1 - Math.min(1, absD)) * 1.4 - 0.3;
        s = baseScale * (1.45 - Math.min(1, absD) * 0.55);
        break;
      }

      // 24. GRID DIVE
      case 'grid-dive': {
        const cols = 3;
        const rows = Math.max(3, Math.ceil(N / cols));
        const col = i % cols;
        const row = Math.floor(i / cols);
        const gx = (col - 1) * (R * 0.54);
        const gy = (1 - (row % 3)) * (R * 0.46) - Math.floor(row / 3) * (R * 1.38);

        const dive = smoothstep(0.08, 0.22, t) * (1 - smoothstep(0.82, 0.95, t));
        const stripT = clamp((t - 0.15) / 0.72, 0, 1);
        const stripX = ((u + stripT * 1.5) % 1 - 0.5) * R * 2.4;

        px = lerp(gx, stripX, dive);
        py = lerp(gy, 0, dive);
        pz = lerp(0, 3.2, dive);
        s = baseScale * lerp(0.86, 1.32, dive);
        break;
      }

      // 25. GRID ZOOM
      case 'grid-zoom': {
        const cols = 3;
        const col = i % cols;
        const row = Math.floor(i / cols) % 3;
        const gx = (col - 1) * (R * 0.54);
        const gy = (1 - row) * (R * 0.46);

        const zoomIn = smoothstep(0.08, 0.20, t) * (1 - smoothstep(0.82, 0.94, t));
        const panX = Math.sin(t * TAU * 1.5) * (R * 0.42) * zoomIn;
        const panY = Math.cos(t * TAU) * (R * 0.32) * zoomIn;

        px = gx * (1 + zoomIn * 0.65) + panX;
        py = gy * (1 + zoomIn * 0.65) + panY;
        pz = zoomIn * 3.4 - Math.floor(i / 9) * 0.4;
        s = baseScale * (0.86 + zoomIn * 0.36);
        break;
      }

      // 26. HERO REEL
      case 'hero-reel': {
        const step = t * N;
        const cur = Math.floor(step);
        const thumbCount = Math.max(1, N - 1);
        if (i === cur % N) {
          px = 0;
          py = 0;
          pz = -1.2;
          s = baseScale * 2.15;
        } else {
          const subIdx = i > (cur % N) ? i - 1 : i;
          const span = R * 0.95;
          px = ((subIdx + 0.5) / thumbCount - 0.5) * span;
          py = 0;
          pz = 1.6;
          s = baseScale * 0.34;
        }
        break;
      }

      // 27. IMAGE TRIAL
      case 'image-trial': {
        const half = t < 0.5;
        const lt = half ? t * 2 : (t - 0.5) * 2;
        const trailPos = ((u * 0.75 + lt * 1.4) % 1.2) - 0.1;
        if (half) {
          // Upper arch right-to-left
          px = (0.5 - trailPos) * R * 1.25;
          py = R * 0.16 + Math.sin(trailPos * Math.PI) * R * 0.28;
        } else {
          // Lower valley left-to-right
          px = (trailPos - 0.5) * R * 1.25;
          py = -R * 0.18 - Math.sin(trailPos * Math.PI) * R * 0.22;
        }
        const env = Math.sin(clamp(trailPos, 0, 1) * Math.PI);
        pz = env * 0.8 + (i - N * 0.5) * 0.02;
        s = baseScale * (0.35 + env * 0.52);
        break;
      }

      // 28. ISO CASCADE
      case 'iso-cascade': {
        const span = R * 1.45;
        const pos = ((u + t) % 1 - 0.5) * span;
        const norm = pos / (span * 0.5);
        px = pos * 1.05;
        py = pos * 0.52;
        pz = -norm * 1.35;
        rx = 0.24;
        ry = -0.44;
        rz = 0.16;
        s = baseScale * (1.22 - Math.abs(norm) * 0.22);
        break;
      }

      // 29. ISO FOCUS
      case 'iso-focus': {
        const step = t * N;
        const cur = Math.floor(step);
        const frac = smoothstep(0.25, 0.8, step - cur);
        let diff = i - (cur + frac);
        while (diff > N / 2) diff -= N;
        while (diff < -N / 2) diff += N;

        if (diff > 0.4) {
          // Top-right queue
          px = R * 0.44 + (diff - 1) * 0.12;
          py = R * 0.28 + (diff - 1) * 0.1;
          pz = -0.3 - diff * 0.15;
          s = baseScale * 0.95;
        } else if (diff < -0.4) {
          // Bottom-left stacked pile
          const pile = Math.min(4, Math.abs(diff) - 1);
          px = -R * 0.46 - pile * 0.09;
          py = -R * 0.28 - pile * 0.08;
          pz = -0.2 - pile * 0.12;
          s = baseScale * 0.92;
        } else {
          // Center focus dwell
          px = diff * R * 0.85;
          py = diff * R * 0.55;
          pz = 0.9;
          s = baseScale * 1.15;
        }
        rx = 0.22;
        ry = -0.42;
        rz = 0.14;
        break;
      }

      // 30. ISO ORBIT
      case 'iso-orbit': {
        const cols = 3;
        const col = (i % cols) - 1;
        const row = (Math.floor(i / cols) % 3) - 1;
        const orbitA = t * TAU;
        const cosA = Math.cos(orbitA);
        const sinA = Math.sin(orbitA);
        const gx = col * (R * 0.44);
        const gy = row * (R * 0.44);
        px = gx * cosA - gy * sinA;
        py = (gx * sinA + gy * cosA) * 0.58;
        pz = (gx * sinA + gy * cosA) * 0.45 - Math.floor(i / 9) * 0.35;
        rx = 0.68;
        rz = orbitA;
        s = baseScale * 0.68;
        break;
      }

      // 31. LENS ORBIT A
      case 'lens-orbit-a': {
        if (t < 0.38) {
          const lt = t / 0.38;
          const collapse = smoothstep(0.75, 1.0, lt);
          const pos = ((u + lt * 1.4) % 1 - 0.5) * R * 1.6 * (1 - collapse);
          px = pos;
          pz = (1 - Math.abs(pos) / Math.max(0.1, R * 0.8)) * 1.4;
          s = baseScale * (1.18 - Math.abs(pos) * 0.12);
        } else {
          const lt = (t - 0.38) / 0.62;
          const expand = smoothstep(0.0, 0.14, lt) * (1 - smoothstep(0.86, 1.0, lt));
          if (i === 0) {
            px = 0;
            py = 0;
            pz = 1.2;
            s = baseScale * (0.95 + expand * 0.15);
          } else {
            const a = (i / Math.max(1, N - 1)) * TAU + lt * TAU * 1.5;
            const rad = R * (0.45 + (i % 3) * 0.18) * expand;
            px = Math.cos(a) * rad * 1.2;
            py = Math.sin(a) * rad * 0.95;
            pz = -0.3 + (i % 3) * 0.25;
            s = baseScale * 0.78;
          }
        }
        break;
      }

      // 32. LENS ORBIT B
      case 'lens-orbit-b': {
        if (t < 0.72) {
          const lt = t / 0.72;
          const collapse = smoothstep(0.82, 1.0, lt);
          const pos = ((u + lt * 1.8) % 1 - 0.5) * R * 1.6 * (1 - collapse);
          px = pos;
          pz = (1 - Math.abs(pos) / Math.max(0.1, R * 0.8)) * 1.4;
          s = baseScale * (1.18 - Math.abs(pos) * 0.12);
        } else {
          const lt = (t - 0.72) / 0.28;
          const exp = smoothstep(0.15, 0.75, lt);
          const col = (i % 3) - 1;
          const row = 1 - (Math.floor(i / 3) % 3);
          px = col * R * 0.54 * exp;
          py = row * R * 0.46 * exp;
          pz = i === 0 ? 0.4 : 0;
          s = baseScale * lerp(0.75, 0.86, exp);
        }
        break;
      }

      // 33. LENS ORBIT C
      case 'lens-orbit-c': {
        if (t < 0.65) {
          const lt = t / 0.65;
          const collapse = smoothstep(0.8, 1.0, lt);
          const pos = ((u + lt * 1.6) % 1 - 0.5) * R * 1.6 * (1 - collapse);
          px = pos;
          pz = (1 - Math.abs(pos) / Math.max(0.1, R * 0.8)) * 1.4;
          s = baseScale * (1.18 - Math.abs(pos) * 0.12);
        } else {
          const lt = (t - 0.65) / 0.35;
          const exp = smoothstep(0.08, 0.32, lt) * (1 - smoothstep(0.72, 0.96, lt));
          const col = (i % 3) - 1;
          const row = 1 - (Math.floor(i / 3) % 3);
          px = col * R * 0.54 * exp;
          py = row * R * 0.46 * exp;
          pz = i === 0 ? 0.5 : 0;
          s = baseScale * lerp(0.75, 0.86, exp);
        }
        break;
      }

      // 34. MOSAIC MARQUE
      case 'mosaic-marque': {
        const span = R * 2.2;
        const xPos = (((1 - u) + t) % 1 - 0.5) * span;
        const slot = i % 3;
        px = xPos;
        if (slot === 0) {
          py = 0;
          s = baseScale * 1.18;
        } else if (slot === 1) {
          py = R * 0.25;
          s = baseScale * 0.56;
        } else {
          py = -R * 0.25;
          s = baseScale * 0.56;
        }
        break;
      }

      // 35. MOSAIC WIPE
      case 'mosaic-wipe': {
        const step = t * N;
        const cur = Math.floor(step);
        const frac = step - cur;
        const wipe = smoothstep(0.25, 0.85, frac);
        if (i === cur % N) {
          px = 0;
          py = 0;
          pz = 0.2;
          s = baseScale * 1.75;
        } else if (i === (cur + 1) % N) {
          px = (1 - wipe) * R * 0.35;
          py = -(1 - wipe) * R * 0.25;
          pz = 0.25 + wipe * 0.1;
          s = baseScale * (0.4 + wipe * 1.35);
        } else {
          const tileIdx = i % 6;
          const col = (tileIdx % 3) - 1;
          const row = Math.floor(tileIdx / 3) - 0.5;
          const pulse = Math.sin(wipe * Math.PI);
          px = col * R * 0.42;
          py = row * R * 0.38;
          pz = 0.35;
          s = baseScale * pulse * 0.52;
        }
        break;
      }

      // 36. ORBIT BLOOM
      case 'orbit-bloom': {
        const wing = i % 2 === 0 ? -1 : 1;
        const wingIdx = Math.floor(i / 2);
        const wingCount = Math.max(1, Math.ceil(N / 2));
        const a = (wingIdx / wingCount) * TAU + t * TAU * 1.25;
        const rad = R * 0.46;
        px = wing * (R * 0.38) + Math.cos(a) * rad * 0.55;
        py = Math.sin(a) * rad * 0.72;
        pz = Math.sin(a) * rad * 0.65;
        ry = wing * 0.65 + Math.cos(a) * 0.35;
        rx = Math.sin(a) * 0.25;
        s = baseScale * 0.85;
        break;
      }

      // 37. ORBIT CAROUSEL
      case 'orbit-carousel': {
        const step = t * N;
        const idx = Math.floor(step);
        const frac = smoothstep(0.2, 0.8, step - idx);
        const a = ((i - (idx + frac)) / N) * TAU;
        px = Math.sin(a) * R * 0.62;
        py = 0;
        pz = Math.cos(a) * R * 0.45;
        s = baseScale * (0.85 + Math.max(0, Math.cos(a)) * 0.45);
        break;
      }

      // 38. ORBIT GLOBE
      case 'orbit-globe': {
        const golden = Math.PI * (3 - Math.sqrt(5));
        const yNorm = 1 - ((i + 0.5) / N) * 2;
        const radAtY = Math.sqrt(Math.max(0, 1 - yNorm * yNorm));
        const theta = golden * i + t * TAU;
        const rad = R * 0.52;
        px = Math.cos(theta) * radAtY * rad;
        py = yNorm * rad;
        pz = Math.sin(theta) * radAtY * rad;
        s = baseScale * 0.72;
        break;
      }

      // 39. ORBIT SHOWCASE
      case 'orbit-showcase': {
        const a = u * TAU + t * TAU;
        const rad = R * 0.64;
        px = Math.sin(a) * rad;
        py = -Math.cos(a) * R * 0.16;
        pz = Math.cos(a) * rad * 0.72;
        s = baseScale * (0.68 + (Math.cos(a) + 1) * 0.26);
        break;
      }

      // 40. PHOTO ORBIT
      case 'photo-orbit': {
        const a = u * TAU - t * TAU;
        const rad = R * 0.48;
        px = Math.cos(a) * rad;
        py = Math.sin(a) * rad;
        pz = (i - N * 0.5) * 0.02;
        s = baseScale * 0.76;
        break;
      }

      // 41. POP PARADE A
      case 'pop-parade-a': {
        const step = t * N;
        const cur = Math.floor(step);
        const frac = step - cur;
        const rank = (i - cur + N) % N;
        if (rank === 0) {
          const pop = smoothstep(0.0, 0.28, frac);
          pz = 0.8;
          s = baseScale * (0.2 + pop * 1.15);
        } else {
          pz = 0.75 - rank * 0.05;
          s = baseScale * 1.35;
        }
        break;
      }

      // 42. POP PARADE B
      case 'pop-parade-b': {
        const lane = (i % 3) - 1;
        const span = R * 2.1;
        px = ((u + t * 1.3) % 1 - 0.5) * span;
        py = lane * R * 0.34;
        pz = (i % 4) * 0.15;
        s = baseScale * 0.88;
        break;
      }

      // 43. POSITION DANCE
      case 'position-dance': {
        const step = t * N;
        const cur = Math.floor(step);
        const frac = easeInOutCubic(step - cur);
        const slotA = (i + cur) % N;
        const slotB = (i + cur + 1) % N;
        const posFor = (slot: number) => {
          const a = (slot / N) * TAU;
          const rad = slot % 3 === 0 ? R * 0.18 : R * 0.52;
          return {
            x: Math.cos(a) * rad * 1.15,
            y: Math.sin(a) * rad * 0.88,
            sc: slot % 3 === 0 ? 1.12 : 0.66,
          };
        };
        const pA = posFor(slotA);
        const pB = posFor(slotB);
        px = lerp(pA.x, pB.x, frac);
        py = lerp(pA.y, pB.y, frac);
        pz = pA.sc > 0.9 ? 0.5 : 0;
        s = baseScale * lerp(pA.sc, pB.sc, frac);
        break;
      }

      // 44. POSTER BUST
      case 'poster-bust': {
        const step = t * N;
        const cur = Math.floor(step);
        const frac = step - cur;
        const rank = (i - cur + N) % N;
        if (rank === 0) {
          const bust = smoothstep(0.15, 0.78, frac);
          pz = 0.6;
          s = baseScale * lerp(0.65, 2.15, bust);
        } else {
          pz = 0.4 - rank * 0.05;
          s = baseScale * 2.15;
        }
        break;
      }

      // 45. ROLODEX
      case 'rolodex': {
        const step = t * N;
        const cur = Math.floor(step);
        const frac = easeInOutCubic(step - cur);
        const rank = (i - cur + N) % N;
        const h = baseScale * 0.52;
        if (rank === 0) {
          const flipA = frac * Math.PI * 0.95;
          py = -h * (1 - Math.cos(flipA));
          pz = 0.6 + Math.sin(flipA) * h;
          rx = flipA;
        } else {
          py = Math.min(rank, 3) * 0.07;
          pz = 0.55 - rank * 0.06;
        }
        s = baseScale * 1.25;
        break;
      }

      // 46. SCATTER DIAL
      case 'scatter-dial': {
        const toDial = smoothstep(0.12, 0.28, t) * (1 - smoothstep(0.84, 0.96, t));
        const arch = smoothstep(0.42, 0.56, t) * (1 - smoothstep(0.74, 0.86, t));
        const scA = i * 2.39996;
        const scR = R * (0.25 + (i % 4) * 0.16);
        const sx = Math.cos(scA) * scR * 1.25;
        const sy = Math.sin(scA) * scR * 0.9;
        const dialA = u * TAU + t * TAU * 1.4;
        const dx = Math.cos(dialA) * R * 0.48;
        const dy = Math.sin(dialA) * R * 0.44;
        const archPos = ((u + t * 1.8) % 1 - 0.5) * R * 1.5;
        const ay = -R * 0.22 + Math.cos((archPos / Math.max(0.1, R * 0.75)) * Math.PI * 0.5) * R * 0.25;
        const midX = lerp(sx, dx, toDial);
        const midY = lerp(sy, dy, toDial);
        px = lerp(midX, archPos, arch);
        py = lerp(midY, ay, arch);
        pz = arch * 0.6 + (i - N * 0.5) * 0.02;
        s = baseScale * lerp(0.72, 0.85, arch);
        break;
      }

      // 47. SHOWCASE SCREEN
      case 'showcase-screen': {
        const step = t * N;
        const idx = Math.floor(step);
        const frac = smoothstep(0.2, 0.8, step - idx);
        const a = ((i - (idx + frac)) / N) * TAU;
        const rad = R * 0.58;
        px = Math.sin(a) * rad;
        py = 0;
        pz = Math.cos(a) * rad - rad * 0.35;
        ry = a;
        s = baseScale * 1.18;
        break;
      }

      // 48. SPHERE CASCADE
      case 'sphere-cascade': {
        const cols = Math.max(4, Math.ceil(Math.sqrt(N * 1.2)));
        const rows = Math.max(3, Math.ceil(N / cols));
        const col = i % cols;
        const row = Math.floor(i / cols);
        const xNorm = ((col + 0.5) / cols - 0.5) * 2;
        const yRaw = (((row / rows) - t) % 1 + 1) % 1;
        const yNorm = (yRaw - 0.5) * 2;
        const sphereR = R * 0.75;
        px = xNorm * sphereR * 1.1;
        py = yNorm * sphereR * 0.88;
        pz = Math.cos(xNorm * 0.8) * Math.cos(yNorm * 0.8) * sphereR * 0.55 - sphereR * 0.3;
        ry = xNorm * 0.42;
        rx = -yNorm * 0.36;
        s = baseScale * 0.54;
        break;
      }

      // 49. SPHERE WALL
      case 'sphere-wall': {
        const cols = Math.max(4, Math.ceil(Math.sqrt(N * 1.2)));
        const rows = Math.max(3, Math.ceil(N / cols));
        const col = i % cols;
        const row = Math.floor(i / cols);
        const xRaw = ((col / cols) + t) % 1;
        const xNorm = (xRaw - 0.5) * 2;
        const yNorm = ((row + 0.5) / rows - 0.5) * 2;
        const sphereR = R * 0.75;
        px = xNorm * sphereR * 1.15;
        py = yNorm * sphereR * 0.85;
        pz = Math.cos(xNorm * 0.82) * Math.cos(yNorm * 0.82) * sphereR * 0.55 - sphereR * 0.3;
        ry = xNorm * 0.45;
        rx = -yNorm * 0.35;
        s = baseScale * 0.56;
        break;
      }

      // 50. SPIRAL STREAM
      case 'spiral-stream': {
        const turns = 2.2;
        const prog = (u + t) % 1;
        const a = prog * TAU * turns;
        const rad = R * 0.42;
        px = Math.sin(a) * rad;
        py = (prog - 0.5) * R * 1.55;
        pz = Math.cos(a) * rad;
        ry = a;
        s = baseScale * 0.82;
        break;
      }

      // 51. SPREAD COLUMNS
      case 'spread-columns': {
        const spread = smoothstep(0.14, 0.30, t) * (1 - smoothstep(0.72, 0.88, t));
        const col = (i % 3) - 1;
        const dir = col === 0 ? -1 : 1;
        const rowPos = (((Math.floor(i / 3) / Math.max(1, Math.ceil(N / 3))) + t * 1.8 * dir) % 1 + 1) % 1 - 0.5;
        px = col * R * 0.54 * spread;
        py = rowPos * R * 1.45 * spread;
        pz = i === 0 ? 0.35 : 0;
        s = baseScale * 0.86;
        break;
      }

      // 52. SPREAD ROWS
      case 'spread-rows': {
        const spread = smoothstep(0.14, 0.30, t) * (1 - smoothstep(0.72, 0.88, t));
        const row = 1 - (i % 3);
        const dir = row === 0 ? 1 : -1;
        const colPos = (((Math.floor(i / 3) / Math.max(1, Math.ceil(N / 3))) + t * 1.8 * dir) % 1 + 1) % 1 - 0.5;
        px = colPos * R * 1.65 * spread;
        py = row * R * 0.46 * spread;
        pz = i === 0 ? 0.35 : 0;
        s = baseScale * 0.86;
        break;
      }

      // 53. STACK SLIDE
      case 'stack-slide': {
        const step = t * N;
        const cur = Math.floor(step);
        const frac = smoothstep(0.25, 0.85, step - cur);
        const rank = (i - cur + N) % N;
        if (rank === 0) {
          px = -frac * R * 1.6;
          pz = 0.6;
        } else if (rank === 1) {
          px = (1 - frac) * R * 1.6;
          pz = 0.55;
        } else {
          px = 0;
          pz = 0.4 - rank * 0.05;
        }
        s = baseScale * 1.48;
        break;
      }

      // 54. SWEEP RING
      case 'sweep-ring': {
        const open = smoothstep(0.06, 0.22, t) * (1 - smoothstep(0.68, 0.82, t));
        const heroPulse = smoothstep(0.80, 0.90, t) * (1 - smoothstep(0.92, 1.0, t));
        const a = u * TAU - t * TAU * 1.35;
        const rad = R * 0.52 * open;
        px = Math.cos(a) * rad * 1.25;
        py = Math.sin(a) * rad * 0.88;
        pz = (i === 0 ? 0.6 : 0) + (i - N * 0.5) * 0.015;
        s = baseScale * (0.72 + (i === 0 ? heroPulse * 0.65 : 0));
        break;
      }

      // 55. TOTEM WALL
      case 'totem-wall': {
        const cols = 4;
        const col = i % cols;
        const dir = col % 2 === 0 ? 1 : -1;
        const rowsInCol = Math.max(1, Math.ceil(N / cols));
        const row = Math.floor(i / cols);
        const yRaw = (((row / rowsInCol) + t * 1.5 * dir) % 1 + 1) % 1 - 0.5;
        px = (col - 1.5) * (R * 0.48);
        py = yRaw * (R * 1.65);
        s = baseScale * 0.68;
        break;
      }

      // 56. TRIPLE SCENE A
      case 'triple-scene-a': {
        if (t < 0.48) {
          const lt = t / 0.48;
          const step = lt * N * 0.65;
          const idx = Math.floor(step);
          const frac = smoothstep(0.2, 0.8, step - idx);
          let diff = i - (idx + frac);
          while (diff > N / 2) diff -= N;
          while (diff < -N / 2) diff += N;
          px = 0;
          py = -diff * R * 1.15;
          pz = 0.5 - Math.abs(diff) * 0.2;
          s = baseScale * 1.12;
        } else {
          const lt = (t - 0.48) / 0.52;
          const col = (i % 3) - 1;
          const dir = col === 0 ? -1 : 1;
          const rowsInCol = Math.max(1, Math.ceil(N / 3));
          const row = Math.floor(i / 3);
          const yRaw = (((row / rowsInCol) + lt * 1.8 * dir) % 1 + 1) % 1 - 0.5;
          px = col * R * 0.52;
          py = yRaw * R * 1.55;
          s = baseScale * 0.78;
        }
        break;
      }

      // 57. TRIPLE SCENE B
      case 'triple-scene-b': {
        if (t < 0.42) {
          const lt = t / 0.42;
          const step = (i % 3) - 1;
          px = step * R * 0.42;
          py = -step * R * 0.26 + Math.sin(lt * TAU) * 0.12;
          pz = -Math.abs(step) * 0.3 - Math.floor(i / 3) * 0.5;
          s = baseScale * 0.82;
        } else if (t < 0.85) {
          const lt = (t - 0.42) / 0.43;
          const step = lt * N * 0.6;
          const idx = Math.floor(step);
          const frac = smoothstep(0.2, 0.8, step - idx);
          let diff = i - (idx + frac);
          while (diff > N / 2) diff -= N;
          while (diff < -N / 2) diff += N;
          px = 0;
          py = -diff * R * 1.15;
          pz = 0.5 - Math.abs(diff) * 0.2;
          s = baseScale * 1.12;
        } else {
          const lt = (t - 0.85) / 0.15;
          const col = (i % 3) - 1;
          const rowsInCol = Math.max(1, Math.ceil(N / 3));
          const row = Math.floor(i / 3);
          const yRaw = (((row / rowsInCol) + lt) % 1) - 0.5;
          px = col * R * 0.52;
          py = yRaw * R * 1.55;
          s = baseScale * 0.78;
        }
        break;
      }

      // 58. VORTEX SPIN
      case 'vortex-spin': {
        const ring = i % 2;
        const ringIdx = Math.floor(i / 2);
        const ringCount = Math.max(1, Math.ceil(N / 2));
        const a = (ringIdx / ringCount) * TAU + t * TAU * (ring === 0 ? 1 : -1.35);
        const rad = R * (ring === 0 ? 0.54 : 0.34);
        px = Math.cos(a) * rad;
        py = Math.sin(a) * rad;
        pz = ring === 0 ? 0.2 : -0.45;
        rz = a - Math.PI / 2;
        rx = 0.32;
        s = baseScale * (ring === 0 ? 0.68 : 0.46);
        break;
      }

      // 59. WHEEL CAROUSEL
      case 'wheel-carousel': {
        const step = t * N;
        const idx = Math.floor(step);
        const frac = smoothstep(0.22, 0.8, step - idx);
        let diff = i - (idx + frac);
        while (diff > N / 2) diff -= N;
        while (diff < -N / 2) diff += N;
        const a = diff * 0.55;
        px = Math.sin(a) * R * 0.82;
        py = -(1 - Math.cos(a)) * R * 0.35;
        pz = (Math.cos(a) - 1) * 1.2 + 0.6;
        rz = -a * 0.32;
        s = baseScale * (1.38 - Math.min(0.6, Math.abs(diff) * 0.32));
        break;
      }

      // 60. WHEEL SPIN BOTTOM
      case 'wheel-spin-bottom': {
        const a = u * TAU - t * TAU;
        const rad = R * 0.58;
        px = Math.cos(a) * rad;
        py = -R * 0.46 + Math.sin(a) * rad;
        pz = (i - N * 0.5) * 0.015;
        rz = a - Math.PI / 2;
        s = baseScale * 0.72;
        break;
      }

      // 61. WHEEL SPIN (Default)
      case 'wheel-spin':
      default: {
        const a = u * TAU - t * TAU;
        const rad = R * 0.52;
        px = Math.cos(a) * rad;
        py = Math.sin(a) * rad;
        pz = (i - N * 0.5) * 0.015;
        rz = a - Math.PI / 2;
        s = baseScale * 0.68;
        break;
      }
    }

    // Organic gentle float
    if (floatAmp > 0) {
      py += Math.sin(t * TAU * 2 + i * 1.17) * floatAmp;
      px += Math.cos(t * TAU * 2 + i * 0.93) * floatAmp * 0.6;
    }

    card.position.set(px * gX, py * gY, pz * gZ);
    card.rotation.set(rx, ry, rz);
    const finalS = Math.max(0.001, s);
    card.scale.set(finalS * p.cardScaleX, finalS * p.cardScaleY, finalS);
  }
}