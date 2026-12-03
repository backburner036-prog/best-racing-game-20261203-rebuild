// Sirkuit Nusantara — track geometry: closed Catmull-Rom centreline,
// dense sampling, progress lookup and the road edges the renderer draws.
import { TRACK_POINTS, TRACK_SAMPLES, ROAD_HALF } from './config.js';

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return [
    0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

// Sample the closed spline into evenly-usable points with cumulative length.
export function buildTrack() {
  const pts = TRACK_POINTS;
  const n = pts.length;
  const raw = [];
  const per = Math.floor(TRACK_SAMPLES / n);
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    for (let j = 0; j < per; j++) raw.push(catmullRom(p0, p1, p2, p3, j / per));
  }
  // Cumulative arc length, then resample to exactly TRACK_SAMPLES even steps.
  const cum = [0];
  for (let i = 1; i <= raw.length; i++) {
    const a = raw[i - 1], b = raw[i % raw.length];
    cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const total = cum[raw.length];
  const samples = [];
  let seg = 0;
  for (let i = 0; i < TRACK_SAMPLES; i++) {
    const d = (i / TRACK_SAMPLES) * total;
    while (seg < raw.length - 1 && cum[seg + 1] < d) seg++;
    const a = raw[seg], b = raw[(seg + 1) % raw.length];
    const span = Math.max(1e-6, cum[seg + 1] - cum[seg]);
    const f = Math.min(1, Math.max(0, (d - cum[seg]) / span));
    samples.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]);
  }
  // Tangents + normals per sample.
  const tangents = samples.map((_, i) => {
    const a = samples[(i - 1 + samples.length) % samples.length];
    const b = samples[(i + 1) % samples.length];
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) || 1;
    return [dx / len, dy / len];
  });
  const normals = tangents.map(([tx, ty]) => [-ty, tx]);
  return { samples, tangents, normals, length: total, count: samples.length };
}

// progress in [0,1) along the centreline.
export function pointAt(track, progress) {
  const p = ((progress % 1) + 1) % 1;
  const i = Math.floor(p * track.count) % track.count;
  return { point: track.samples[i], tangent: track.tangents[i], normal: track.normals[i], index: i };
}

// Nearest sample to (x,y), searching a window around lastIndex (cheap + stable).
// Returns { index, progress, dist, side } where side is signed lateral offset.
export function nearestOnTrack(track, x, y, lastIndex) {
  const n = track.count;
  const win = 40;
  let best = -1, bestD2 = Infinity;
  for (let k = -win; k <= win; k++) {
    const i = (((lastIndex + k) % n) + n) % n;
    const s = track.samples[i];
    const d2 = (s[0] - x) ** 2 + (s[1] - y) ** 2;
    if (d2 < bestD2) { bestD2 = d2; best = i; }
  }
  // If the window lost the car (teleport / shot setup), fall back to a full scan.
  if (bestD2 > 120 * 120) {
    for (let i = 0; i < n; i++) {
      const s = track.samples[i];
      const d2 = (s[0] - x) ** 2 + (s[1] - y) ** 2;
      if (d2 < bestD2) { bestD2 = d2; best = i; }
    }
  }
  const s = track.samples[best];
  const nor = track.normals[best];
  const side = (x - s[0]) * nor[0] + (y - s[1]) * nor[1];
  return { index: best, progress: best / n, dist: Math.sqrt(bestD2), side };
}

// Checkpoints a car must pass, in order, before a lap counts.
export const CHECKPOINTS = [0.25, 0.5, 0.75];

export function roadEdges(track) {
  const left = [], right = [];
  for (let i = 0; i < track.count; i++) {
    const s = track.samples[i], n = track.normals[i];
    left.push([s[0] + n[0] * ROAD_HALF, s[1] + n[1] * ROAD_HALF]);
    right.push([s[0] - n[0] * ROAD_HALF, s[1] - n[1] * ROAD_HALF]);
  }
  return { left, right };
}
