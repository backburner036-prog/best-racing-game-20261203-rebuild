// Sirkuit Nusantara — physics: one car model for player and AI.
// Arcade handling: accelerate / brake / steer, off-road drag, wall scrape,
// checkpoint lap counting, car-to-car bumps, race position by total distance.
import { CAR, ROAD_HALF, TOTAL_LAPS } from './config.js';
import { nearestOnTrack, pointAt, CHECKPOINTS } from './track.js';

export function makeCar(driver, track, gridSlot) {
  // Grid: two columns behind the start line, player at the back for a chase.
  const back = 0.02 + gridSlot * 0.012;
  const lateral = (gridSlot % 2 === 0 ? -1 : 1) * 16;
  const at = pointAt(track, (1 - back) % 1);
  const x = at.point[0] + at.normal[0] * lateral;
  const y = at.point[1] + at.normal[1] * lateral;
  const angle = Math.atan2(at.tangent[1], at.tangent[0]);
  return {
    driver, x, y, angle, speed: 0,
    lap: 1, progress: at.index / track.count, lastIndex: at.index,
    // Unwrapped progress: keeps growing past the start line, so totalDist
    // is monotonic all race (rankings + rubber-band read it).
    unwrapped: (1 - back) % 1, prevProgress: at.index / track.count,
    totalDist: ((1 - back) % 1) * track.length,
    checkpoints: 0, lapStart: 0,
    lapTimes: [], bestLap: null, finished: false, finishTime: null,
    offRoad: false, sliding: 0, bump: 0, place: gridSlot + 1,
  };
}

function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

// steer in [-1,1], throttle in [0,1], brake in [0,1]. dt seconds.
export function updateCar(car, track, steer, throttle, brake, dt) {
  const near = nearestOnTrack(track, car.x, car.y, car.lastIndex);
  car.lastIndex = near.index;
  car.progress = near.progress;
  car.offRoad = near.dist > ROAD_HALF - 2;

  // Steering only bites while moving; sharper at low speed, steadier at top.
  const spd = Math.abs(car.speed);
  const speedFactor = Math.min(1, spd / 140) * (1 - Math.min(0.45, spd / 1100));
  car.angle += steer * CAR.turnRate * speedFactor * dt * Math.sign(car.speed || 1);

  // Longitudinal.
  if (throttle > 0) car.speed += CAR.accel * throttle * dt;
  if (brake > 0) {
    if (car.speed > 5) car.speed -= CAR.brake * brake * dt;
    else car.speed -= CAR.accel * 0.45 * brake * dt; // reverse
  }
  const dragK = car.offRoad ? 1.7 : 0.22; // 1/s, exponential-ish drag
  car.speed -= car.speed * dragK * dt;
  if (car.offRoad && car.speed > CAR.offMax) car.speed = Math.max(CAR.offMax, car.speed - 500 * dt);
  if (car.speed < -CAR.reverseMax) car.speed = -CAR.reverseMax;
  if (Math.abs(car.speed) < 2 && throttle === 0 && brake === 0) car.speed = 0;

  const nx = car.x + Math.cos(car.angle) * car.speed * dt;
  const ny = car.y + Math.sin(car.angle) * car.speed * dt;

  // Wall scrape: if the new spot is far outside the road, slide along it and bleed speed.
  const near2 = nearestOnTrack(track, nx, ny, near.index);
  if (near2.dist > ROAD_HALF + 14) {
    car.speed *= (1 - 2.2 * dt);
    car.bump = 1;
    // Push back toward the centreline instead of passing through the wall.
    const push = Math.min(30, (near2.dist - ROAD_HALF) * 0.5);
    const s = track.samples[near2.index];
    car.x = nx + (s[0] - nx) * (push / Math.max(1, near2.dist)) * 2;
    car.y = ny + (s[1] - ny) * (push / Math.max(1, near2.dist)) * 2;
  } else {
    car.x = nx; car.y = ny;
  }

  // Drifting: lateral slide shows as skid + dust.
  const heading = Math.atan2(Math.sin(car.angle), Math.cos(car.angle));
  const velAngle = Math.atan2(Math.sin(car.angle), Math.cos(car.angle));
  void heading; void velAngle;
  car.sliding = Math.max(0, car.sliding - dt * 3);
  if (Math.abs(steer) > 0.7 && spd > 260) car.sliding = 1;

  // Lap logic: checkpoints in order, then the start line closes the lap.
  // Unwrapped progress: a small wrapped step per frame, clamped so a
  // nearest-sample glitch (parallel straight) cannot teleport the total.
  let dProg = near.progress - car.prevProgress;
  if (dProg < -0.5) dProg += 1;
  else if (dProg > 0.5) dProg -= 1;
  dProg = Math.max(-0.02, Math.min(0.02, dProg));
  car.unwrapped += dProg;
  car.prevProgress = near.progress;
  car.totalDist = car.unwrapped * track.length;
  const cp = CHECKPOINTS[car.checkpoints];
  if (cp !== undefined && near.progress >= cp && near.progress < cp + 0.2) car.checkpoints++;
  if (car.checkpoints >= CHECKPOINTS.length && near.progress < 0.03 && car.lapStart > 2) {
    const lapTime = car.lapStart;
    car.lapTimes.push(lapTime);
    if (car.bestLap === null || lapTime < car.bestLap) car.bestLap = lapTime;
    car.checkpoints = 0;
    car.lap++;
    car.lapStart = 0;
    car.justLapped = true;
    if (car.lap > TOTAL_LAPS) { car.finished = true; }
  } else {
    car.justLapped = false;
  }
  car.bump = Math.max(0, car.bump - dt * 2);
  return near;
}

// Soft circle push-apart between two cars; a real shunt (closing speed)
// costs both cars a little speed, a mere touch only separates them.
export function collideCars(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const d = Math.hypot(dx, dy);
  const min = 30;
  if (d >= min || d === 0) return false;
  const ux = dx / d, uy = dy / d;
  const push = (min - d) / 2 + 1;
  a.x -= ux * push; a.y -= uy * push;
  b.x += ux * push; b.y += uy * push;
  // Closing speed along the impact normal?
  const avx = Math.cos(a.angle) * a.speed, avy = Math.sin(a.angle) * a.speed;
  const bvx = Math.cos(b.angle) * b.speed, bvy = Math.sin(b.angle) * b.speed;
  const closing = (bvx - avx) * ux + (bvy - avy) * uy;
  if (closing < -10) {
    const avg = (a.speed + b.speed) / 2;
    a.speed = avg * 0.97; b.speed = avg * 0.97;
  }
  a.bump = 1; b.bump = 1;
  return true;
}

// Rank cars: finished first (by finish time), then by total distance.
export function rankCars(cars) {
  const order = [...cars].sort((a, b) => {
    if (a.finished && b.finished) return (a.finishTime ?? 9e9) - (b.finishTime ?? 9e9);
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.totalDist - a.totalDist;
  });
  order.forEach((c, i) => { c.place = i + 1; });
  return order;
}

export function formatTime(t) {
  if (t === null || t === undefined || !Number.isFinite(t)) return '--:--.---';
  const m = Math.floor(t / 60), s = t - m * 60;
  return `${m}:${s.toFixed(3).padStart(6, '0')}`;
}
