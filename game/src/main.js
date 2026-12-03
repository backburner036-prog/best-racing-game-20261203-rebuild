// Sirkuit Nusantara — main loop: states, timing, wiring.
// start -> countdown -> race -> finish, with pause and instant restart.
import { VIEW, DRIVERS, TOTAL_LAPS } from './config.js';
import { buildTrack } from './track.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { makeCar, updateCar, collideCars, rankCars } from './physics.js';
import { driveAI } from './ai.js';
import { render } from './render.js';
import { applyShot, installShotHook } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.w;
canvas.height = VIEW.h;

const input = createInput(canvas);
const audio = createAudio();
const track = buildTrack();

function newWorld() {
  // Grid: player starts at the BACK (slot 3) for a chase; AI ahead.
  const cars = DRIVERS.map((d, i) => makeCar(d, track, DRIVERS.length - 1 - i));
  return {
    track, cars,
    state: 'start', // start | countdown | race | paused | finish
    time: 0, raceTime: 0, countdown: 3, countT: 0,
    skids: [], dust: [],
    startButton: null, restartButton: null,
    shotMode: false,
  };
}

let world = newWorld();
installShotHook(world);
// Debug/testing hook: lets automated checks read live state (harmless in play).
window.__game = { get world() { return world; }, startCountdown, resetRace };

const params = new URLSearchParams(location.search);
if (params.get('shot')) {
  applyShot(world, params);
  world.shotMode = true;
}

function resetRace() {
  const keepShot = world.shotMode;
  world = newWorld();
  world.shotMode = keepShot;
  installShotHook(world);
}

function startCountdown() {
  audio.unlock();
  world.state = 'countdown';
  world.countdown = 3;
  world.countT = 0;
  audio.countBeep(false);
}

function finishRace() {
  world.state = 'finish';
  audio.finish();
  audio.engine(0, false);
  audio.skid(0);
}

function step(dt) {
  world.time += dt;
  const player = world.cars[0];

  if (world.state === 'countdown') {
    world.countT += dt;
    const n = 3 - Math.floor(world.countT);
    if (n !== world.countdown && n >= 0) {
      world.countdown = n;
      audio.countBeep(n === 0);
    }
    if (world.countT >= 3.15) {
      world.state = 'race';
      world.raceTime = 0;
      for (const c of world.cars) c.lapStart = 0;
    }
    return;
  }
  if (world.state !== 'race') return;

  world.raceTime += dt;
  for (const c of world.cars) if (!c.finished) c.lapStart += dt;

  // Player.
  const steer = (input.left ? -1 : 0) + (input.right ? 1 : 0);
  const throttle = input.up ? 1 : 0;
  const brake = input.down ? 1 : 0;
  updateCar(player, track, steer, throttle, brake, dt);

  // AI rivals.
  for (const c of world.cars.slice(1)) {
    if (c.finished) { updateCar(c, track, 0, 0, 0.6, dt); continue; }
    const cmd = driveAI(c, track, player);
    updateCar(c, track, cmd.steer, cmd.throttle, cmd.brake, dt);
  }

  // Car-to-car bumps.
  for (let i = 0; i < world.cars.length; i++) {
    for (let j = i + 1; j < world.cars.length; j++) {
      if (collideCars(world.cars[i], world.cars[j])) audio.bump();
    }
  }
  rankCars(world.cars);

  // Lap chime + finish.
  if (player.justLapped) audio.chime();
  if (player.finished && player.finishTime === null) {
    player.finishTime = world.raceTime;
  }
  for (const c of world.cars.slice(1)) {
    if (c.finished && c.finishTime === null) c.finishTime = world.raceTime + (c.place - 1) * 0.4;
  }
  if (player.finished) finishRace();

  // Skid marks + dust when sliding or off-road.
  for (const c of world.cars) {
    if (c.sliding > 0.5 && Math.abs(c.speed) > 200) {
      const bx = c.x - Math.cos(c.angle) * 14, by = c.y - Math.sin(c.angle) * 14;
      world.skids.push({ x1: bx, y1: by, x2: bx - Math.cos(c.angle) * 8, y2: by - Math.sin(c.angle) * 8, life: 1 });
    }
    if (c.offRoad && Math.abs(c.speed) > 60 && Math.random() < 0.5) {
      world.dust.push({ x: c.x + (Math.random() - 0.5) * 20, y: c.y + (Math.random() - 0.5) * 20, r: 5 + Math.random() * 5, life: 1, color: '#cbb98a' });
    }
  }
  if (world.skids.length > 220) world.skids.splice(0, world.skids.length - 220);
  if (world.dust.length > 120) world.dust.splice(0, world.dust.length - 120);
  for (const m of world.skids) m.life -= dt * 0.25;
  for (const p of world.dust) p.life -= dt * 1.4;
  world.skids = world.skids.filter((m) => m.life > 0);
  world.dust = world.dust.filter((p) => p.life > 0);

  // Audio follows the player.
  audio.engine(Math.min(1, Math.abs(player.speed) / 430), true);
  audio.skid(player.sliding > 0.5 ? 1 : 0);
}

function handleMenus() {
  const click = input.consumeClick();
  if (world.state === 'start') {
    if (input.pressed('Enter') || input.pressed('Space')) startCountdown();
    if (click && world.startButton) {
      const b = world.startButton;
      if (click.x >= b.x && click.x <= b.x + b.w && click.y >= b.y && click.y <= b.y + b.h) startCountdown();
    }
  } else if (world.state === 'finish') {
    if (input.pressed('KeyR')) { resetRace(); startCountdown(); }
    if (click && world.restartButton) {
      const b = world.restartButton;
      if (click.x >= b.x && click.x <= b.x + b.w && click.y >= b.y && click.y <= b.y + b.h) { resetRace(); startCountdown(); }
    }
  }
  if (input.pressed('KeyP')) {
    if (world.state === 'race') { world.state = 'paused'; audio.engine(0, false); }
    else if (world.state === 'paused') world.state = 'race';
  }
  if (input.pressed('KeyM')) audio.toggleMute();
  if (input.pressed('KeyR') && world.state === 'race') { resetRace(); startCountdown(); }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  handleMenus();
  if (!world.shotMode) step(dt);
  input.clearEdges();
  render(ctx, world, input);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Status line for screen readers (and a hook for automated checks).
const statusEl = document.getElementById('status');
setInterval(() => {
  if (!statusEl) return;
  const p = world.cars[0];
  statusEl.textContent = `Sirkuit Nusantara, lap ${Math.min(p.lap, TOTAL_LAPS)} dari ${TOTAL_LAPS}, posisi ${p.place} dari 4, kecepatan ${Math.round(Math.abs(p.speed) * 0.55)} kilometer per jam.`;
}, 1000);
