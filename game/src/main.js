// Sirkuit Nusantara — main: loop game, mesin state, input, suara, hook shot.
// Satu tugas per file: loop di sini, gambar di render.js, fisika di physics.js.
import { VIEW, DRIVERS, TOTAL_LAPS } from './config.js';
import { buildTrack } from './track.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { makeCar, updateCar, collideCars, rankCars } from './physics.js';
import { driveAI } from './ai.js';
import { render, START_BTN, AGAIN_BTN } from './render.js';
import { applyShot, installShotHook } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.w;
canvas.height = VIEW.h;

const track = buildTrack();
const input = createInput(canvas);
const audio = createAudio();

// Dunia game: semua yang render + shot hook baca dan ubah.
const world = {
  state: 'start',
  time: 0,
  countT: 3,
  raceTime: 0,
  track,
  cars: [],
  skids: [],
  dust: [],
};

// Acak deterministik (debu saja): seed di-reset tiap balapan supaya shot sama.
let seed = 12345;
function rnd() {
  seed = (seed * 1103515245 + 12345) & 0x7fffffff;
  return seed / 0x7fffffff;
}

// Jejak ban pemain: posisi frame lalu untuk ruas skid.
let prevX = 0, prevY = 0;

function resetGrid() {
  world.cars = DRIVERS.map((d, i) => makeCar(d, track, i));
  world.raceTime = 0;
  world.skids = [];
  world.dust = [];
  seed = 12345;
  // Ruas skid pertama mulai dari grid, bukan dari (0, 0).
  prevX = world.cars[0].x;
  prevY = world.cars[0].y;
}

function beginCountdown() {
  resetGrid();
  world.state = 'countdown';
  world.countT = 3;
  world.shown = 3;
  audio.unlock();
  audio.countBeep(false);
}

function inside(click, btn) {
  return click && click.x >= btn.x && click.x <= btn.x + btn.w
    && click.y >= btn.y && click.y <= btn.y + btn.h;
}

resetGrid();
window.__game = { world };
installShotHook(world);

// Mode screenshot: ?shot=race|duel|finish|start menata dunia persis.
// Saat shot aktif, simulasi DIBEKUKAN supaya hasil jepretan deterministik:
// mobil tetap di posisi yang ditata applyShot, kecepatan + TIME tidak
// meluruh selama Playwright menunggu sebelum screenshot.
const params = new URLSearchParams(location.search);
const shotMode = params.has('shot');
if (shotMode) applyShot(world, params);

// (prevX/prevY dideklarasi di atas, diisi resetGrid.)


function tickRace(dt) {
  world.raceTime += dt;
  const p = world.cars[0];

  // Kontrol pemain: panah / WASD, dibaca tiap frame.
  const steer = (input.left ? -1 : 0) + (input.right ? 1 : 0);
  const throttle = input.up ? 1 : 0;
  const brake = input.down ? 1 : 0;
  updateCar(p, track, steer, throttle, brake, dt);

  // Rival AI: masing-masing kejar racing line-nya sendiri.
  for (let i = 1; i < world.cars.length; i++) {
    const c = world.cars[i];
    const cmd = driveAI(c, track, p);
    updateCar(c, track, cmd.steer, cmd.throttle, cmd.brake, dt);
  }

  // Tabrakan antar-mobil; senggolan dengan pemain berbunyi.
  for (let i = 0; i < world.cars.length; i++) {
    for (let j = i + 1; j < world.cars.length; j++) {
      if (collideCars(world.cars[i], world.cars[j]) && (i === 0 || j === 0)) audio.bump();
    }
  }
  rankCars(world.cars);

  // Stopwatch lap: diakumulasi di sini karena updateCar hanya membacanya.
  for (const c of world.cars) c.lapStart += dt;
  for (const c of world.cars) {
    if (c.finished && c.finishTime === null) c.finishTime = world.raceTime;
  }

  // Jejak ban saat ngepot + debu saat keluar aspal.
  const spd = Math.abs(p.speed);
  if (p.sliding > 0.5 && spd > 120) {
    world.skids.push({ x1: prevX, y1: prevY, x2: p.x, y2: p.y, life: 1 });
    if (world.skids.length > 240) world.skids.shift();
  }
  if (p.offRoad && spd > 60) {
    world.dust.push({
      x: p.x + (rnd() - 0.5) * 22,
      y: p.y + (rnd() - 0.5) * 22,
      life: 0.7, r: 5 + rnd() * 5,
    });
    if (world.dust.length > 120) world.dust.shift();
  }
  prevX = p.x;
  prevY = p.y;
  for (const s of world.skids) s.life -= dt * 0.35;
  world.skids = world.skids.filter((s) => s.life > 0);
  for (const d of world.dust) d.life -= dt * 1.2;
  world.dust = world.dust.filter((d) => d.life > 0);

  // Suara mengikuti kecepatan + selip.
  audio.engine(Math.min(1, spd / 400), true);
  audio.skid(p.sliding);

  // Pemain finis → layar hasil.
  if (p.finished) {
    world.state = 'finish';
    audio.finish();
    return;
  }
  if (input.pressed('KeyP')) world.state = 'paused';
  if (input.pressed('KeyR')) beginCountdown();
  if (input.pressed('KeyM')) audio.toggleMute();
}

function tick(dt) {
  // Diorama screenshot: jangan jalankan simulasi sama sekali.
  if (shotMode) return;
  const click = input.consumeClick();
  if (world.state === 'start') {
    if (inside(click, START_BTN) || input.pressed('Enter') || input.pressed('Space')) {
      beginCountdown();
    }
    return;
  }
  if (world.state === 'countdown') {
    world.countT -= dt;
    const n = Math.ceil(world.countT);
    if (n < world.shown && n >= 1) {
      world.shown = n;
      audio.countBeep(false);
    }
    if (world.countT <= 0) {
      world.state = 'race';
      world.raceTime = 0;
      for (const c of world.cars) c.lapStart = 0;
      audio.countBeep(true);
    }
    return;
  }
  if (world.state === 'race') {
    tickRace(dt);
    return;
  }
  if (world.state === 'paused') {
    if (input.pressed('KeyP')) world.state = 'race';
    if (input.pressed('KeyR')) beginCountdown();
    return;
  }
  if (world.state === 'finish') {
    if (inside(click, AGAIN_BTN) || input.pressed('KeyR') || input.pressed('Enter')) {
      beginCountdown();
    }
  }
}

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  world.time += dt;
  tick(dt);
  render(ctx, world, track);
}
requestAnimationFrame(frame);
