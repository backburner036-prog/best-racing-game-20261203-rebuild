// Sirkuit Nusantara — hook deterministik untuk screenshot.
// Dipakai Playwright: ?shot=start | race | duel | finish.
// Semua angka ditulis langsung ke world supaya tiap shot bisa diulang persis.
import { pointAt } from './track.js';
import { rankCars } from './physics.js';
import { KMH } from './config.js';

// Place a car at a track progress with a speed (px/s) and heading along the road.
function placeCar(car, track, progress, speedKmh, lateral = 0) {
  const at = pointAt(track, progress);
  car.x = at.point[0] + at.normal[0] * lateral;
  car.y = at.point[1] + at.normal[1] * lateral;
  car.angle = Math.atan2(at.tangent[1], at.tangent[0]);
  car.speed = speedKmh / KMH;
  car.lastIndex = at.index;
  car.progress = progress;
  car.prevProgress = progress;
  car.unwrapped = (car.lap - 1) + progress;
  car.totalDist = car.unwrapped * track.length;
}

export function applyShot(world, params) {
  const shot = params.get('shot') || 'start';
  const num = (key, fallback) => {
    const raw = params.get(key);
    if (raw === null) return fallback;
    const v = Number(raw);
    return Number.isFinite(v) ? v : fallback;
  };

  if (shot === 'start') {
    world.state = 'start';
    world.time = 1.2;
    return;
  }

  // Race shots: cars on the road, HUD live.
  world.state = 'race';
  world.raceTime = num('time', 84.352);
  const [p, sri, bayu, dewi] = world.cars;

  if (shot === 'duel') {
    // Lap 3, wheel-to-wheel: player 2nd, right behind the leader into the hairpin.
    p.lap = 3; sri.lap = 3; bayu.lap = 3; dewi.lap = 3;
    placeCar(sri, world.track, 0.64, 168, -8);
    placeCar(p, world.track, 0.62, 182, 10);
    placeCar(bayu, world.track, 0.60, 176, -14);
    placeCar(dewi, world.track, 0.58, 171, 6);
    p.bestLap = 38.412; sri.bestLap = 38.905; bayu.bestLap = 39.210; dewi.bestLap = 39.804;
    p.lapStart = 12.4;
    rankCars(world.cars);
    world.time = 2.0;
    return;
  }

  if (shot === 'finish') {
    world.state = 'finish';
    world.raceTime = 118.634;
    p.lap = 3; p.finished = true; p.finishTime = 118.634; p.bestLap = 37.918;
    sri.finished = true; sri.finishTime = 119.205; sri.bestLap = 38.412;
    bayu.finished = true; bayu.finishTime = 121.470; bayu.bestLap = 39.104;
    dewi.finished = true; dewi.finishTime = 124.902; dewi.bestLap = 39.877;
    p.place = 1; sri.place = 2; bayu.place = 3; dewi.place = 4;
    placeCar(p, world.track, 0.012, 0, 0);
    placeCar(sri, world.track, 0.994, 0, -10);
    placeCar(bayu, world.track, 0.985, 0, 12);
    placeCar(dewi, world.track, 0.972, 0, -6);
    world.time = 2.0;
    return;
  }

  // Default 'race': lap 2, flat out on the top straight past the finish line,
  // all four cars in frame, spread along the straight — the cover shot.
  p.lap = 2; sri.lap = 2; bayu.lap = 2; dewi.lap = 2;
  placeCar(p, world.track, 0.16, 187, 8);
  placeCar(sri, world.track, 0.13, 183, -12);
  placeCar(bayu, world.track, 0.10, 179, -6);
  placeCar(dewi, world.track, 0.07, 174, 14);
  rankCars(world.cars);
  p.bestLap = 38.412; sri.bestLap = 38.905; bayu.bestLap = 39.210; dewi.bestLap = 39.804;
  p.lapStart = 6.2;
  // A few skid marks behind the player, for speed you can see.
  world.skids = [
    { x1: 640, y1: 130, x2: 600, y2: 128, life: 0.8 },
    { x1: 640, y1: 146, x2: 600, y2: 144, life: 0.8 },
  ];
  world.time = 2.0;
}

// Also callable from the console / Playwright: window.__shot('race').
export function installShotHook(world) {
  window.__shot = (name) => applyShot(world, new URLSearchParams(`shot=${name}`));
}
