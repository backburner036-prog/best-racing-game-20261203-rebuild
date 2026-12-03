// Sirkuit Nusantara — AI rivals: chase a point ahead on the racing line,
// brake for tight corners, rubber-band gently so the field stays close.
import { pointAt } from './track.js';

function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

// Returns { steer, throttle, brake } for one AI car this frame.
// player: the player car — rubber-band only once the player is racing
// (past the start line), so a parked player never makes the field crawl.
export function driveAI(car, track, player) {
  const speed = Math.abs(car.speed);
  // Look further ahead the faster we go.
  const look = 0.012 + speed * 0.000055;
  const target = pointAt(track, car.progress + look);
  // Aim slightly inside the corner: use the racing line offset.
  const desired = Math.atan2(target.point[1] - car.y, target.point[0] - car.x);
  const diff = wrapAngle(desired - car.angle);
  const steer = Math.max(-1, Math.min(1, diff * 2.4));

  // Corner ahead? Slow down before it: compare tangent now vs ahead.
  const ahead = pointAt(track, car.progress + 0.045);
  const here = pointAt(track, car.progress);
  const turn = Math.abs(wrapAngle(
    Math.atan2(ahead.tangent[1], ahead.tangent[0]) - Math.atan2(here.tangent[1], here.tangent[0])));
  const cornerSpeed = 430 - Math.min(260, turn * 900);

  // Rubber-band: keep the race close for a whole race (criterion 2).
  // Only while the player is actually racing (past the start line).
  const gap = player.totalDist - car.totalDist; // >0: player ahead
  let target_speed = cornerSpeed * (car.driver.skill || 0.95);
  if (player.totalDist > track.length) {
    if (gap > 350) target_speed *= 1.06;      // player far ahead: chase harder
    else if (gap < -350) target_speed *= 0.93; // AI far ahead: ease off
  }
  if (car.offRoad) target_speed = Math.min(target_speed, 150);

  let throttle = 0, brake = 0;
  if (speed < target_speed) throttle = 1;
  else if (speed > target_speed + 25) brake = 0.8;
  return { steer, throttle, brake };
}
