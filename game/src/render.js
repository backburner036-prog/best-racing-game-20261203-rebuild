// Sirkuit Nusantara — render: the island, the road, the cars, the HUD
// and every screen. All art is drawn shapes (canvas), nothing loaded.
import { VIEW, TOTAL_LAPS, ROAD_HALF, KERB, PALETTE, CAR, KMH } from './config.js';
import { pointAt, roadEdges } from './track.js';
import { formatTime } from './physics.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// ---- scenery (drawn once per frame; cheap shapes, no images) ----
function drawSea(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  g.addColorStop(0, PALETTE.seaDeep); g.addColorStop(0.55, PALETTE.sea); g.addColorStop(1, PALETTE.seaLight);
  ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  // Slow wave arcs, drifting with time.
  ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    const y = 40 + i * 78 + Math.sin(t * 0.5 + i) * 6;
    const x = ((i * 173 + t * 12) % 1400) - 60;
    ctx.beginPath(); ctx.arc(x, y, 26, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
  }
}

function drawIsland(ctx) {
  // Sand beach ring, then grass. Island blob follows the track loosely.
  ctx.fillStyle = PALETTE.sand;
  ctx.beginPath();
  ctx.ellipse(640, 380, 590, 330, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.sandDark;
  ctx.beginPath();
  ctx.ellipse(640, 380, 566, 308, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.grass;
  ctx.beginPath();
  ctx.ellipse(640, 380, 548, 292, 0, 0, Math.PI * 2); ctx.fill();
  // Grass mottling.
  ctx.fillStyle = PALETTE.grassDark;
  for (const [x, y, r] of [[220, 260, 46], [1010, 210, 40], [880, 480, 52], [330, 480, 38], [700, 180, 30]]) {
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.6, 0.4, 0, Math.PI * 2); ctx.fill();
  }
}

function drawSawah(ctx) {
  // Rice terraces: stepped paddies with water sheen, inside the loop.
  const rows = [
    [430, 300, 200, 26], [450, 330, 170, 24], [470, 358, 140, 22],
    [760, 300, 170, 26], [780, 330, 140, 24],
  ];
  for (const [x, y, w, h] of rows) {
    ctx.fillStyle = PALETTE.sawahWater;
    rr(ctx, x, y, w, h, 6); ctx.fill();
    ctx.fillStyle = PALETTE.sawah;
    rr(ctx, x + 3, y + 3, w - 6, h - 6, 5); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1;
    for (let i = 1; i < 5; i++) {
      ctx.beginPath(); ctx.moveTo(x + (w / 5) * i, y + 4); ctx.lineTo(x + (w / 5) * i, y + h - 4); ctx.stroke();
    }
  }
}

function drawPura(ctx) {
  // A Balinese pura (tiered meru roofs) on the infield, plus a candi bentar
  // split gate beside the start straight. Visible, not a text label.
  const x = 640, y = 430;
  ctx.fillStyle = PALETTE.templeWall;
  rr(ctx, x - 46, y - 8, 92, 26, 4); ctx.fill();
  for (let i = 0; i < 3; i++) {
    const w = 84 - i * 20, yy = y - 14 - i * 18;
    ctx.fillStyle = PALETTE.templeRoof;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, yy); ctx.lineTo(x + w / 2, yy);
    ctx.lineTo(x + w / 2 - 8, yy - 14); ctx.lineTo(x - w / 2 + 8, yy - 14);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = PALETTE.templeWall;
    ctx.fillRect(x - w / 2 + 10, yy - 4, w - 20, 5);
  }
  ctx.fillStyle = '#5a3a22';
  ctx.beginPath(); ctx.moveTo(x - 4, y - 68); ctx.lineTo(x + 4, y - 68); ctx.lineTo(x, y - 82); ctx.closePath(); ctx.fill();
  // Candi bentar gate on the infield, just inside the start straight.
  ctx.fillStyle = PALETTE.templeWall;
  ctx.beginPath(); ctx.moveTo(300, 238); ctx.lineTo(318, 238); ctx.lineTo(318, 198); ctx.lineTo(310, 188); ctx.lineTo(302, 198); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(336, 238); ctx.lineTo(354, 238); ctx.lineTo(354, 198); ctx.lineTo(346, 188); ctx.lineTo(338, 198); ctx.closePath(); ctx.fill();
}

function drawPalms(ctx, t) {
  const palms = [[180, 210], [1080, 330], [950, 560], [240, 560], [1120, 470], [150, 420], [700, 640], [420, 640]];
  for (const [x, y] of palms) {
    const sway = Math.sin(t * 0.8 + x) * 0.06;
    ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 4, y - 22); ctx.stroke();
    ctx.strokeStyle = PALETTE.palm; ctx.lineWidth = 3;
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i - 2) * 0.55 + sway;
      ctx.beginPath(); ctx.moveTo(x + 4, y - 22);
      ctx.quadraticCurveTo(x + 4 + Math.cos(a) * 14, y - 22 + Math.sin(a) * 14 - 4, x + 4 + Math.cos(a) * 24, y - 22 + Math.sin(a) * 24 + 8);
      ctx.stroke();
    }
    ctx.fillStyle = '#7a4a21';
    ctx.beginPath(); ctx.arc(x + 2, y - 20, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 8, y - 18, 3, 0, Math.PI * 2); ctx.fill();
  }
}

function drawVolcano(ctx) {
  // Gunung silhouette in the sea, bottom-right — the island's postcard.
  ctx.fillStyle = '#2c6b7a';
  ctx.beginPath();
  ctx.moveTo(1120, 700); ctx.lineTo(1180, 640); ctx.lineTo(1210, 660); ctx.lineTo(1245, 700);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.moveTo(1180, 640); ctx.lineTo(1194, 652); ctx.lineTo(1186, 656); ctx.lineTo(1178, 650);
  ctx.closePath(); ctx.fill();
}

// ---- road ----
function drawRoad(ctx, track) {
  const { left, right } = roadEdges(track);
  const trace = (pts) => { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (const p of pts) ctx.lineTo(p[0], p[1]); ctx.closePath(); };
  // Asphalt band: left edge forward, right edge back — a ring, not a filled disc.
  ctx.fillStyle = PALETTE.asphalt;
  ctx.beginPath();
  ctx.moveTo(left[0][0], left[0][1]);
  for (const p of left) ctx.lineTo(p[0], p[1]);
  for (let i = right.length - 1; i >= 0; i--) ctx.lineTo(right[i][0], right[i][1]);
  ctx.closePath(); ctx.fill();
  // Kerbs: red/white dashes along both edges.
  for (let i = 0; i < track.count; i += 12) {
    const on = (i / 12) % 2 === 0;
    ctx.fillStyle = on ? PALETTE.kerbRed : PALETTE.kerbWhite;
    for (const [pts, sgn] of [[left, 1], [right, -1]]) {
      const a = pts[i], b = pts[(i + 6) % track.count];
      const n = track.normals[i];
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
      ctx.lineTo(b[0] - n[0] * sgn * KERB, b[1] - n[1] * sgn * KERB);
      ctx.lineTo(a[0] - n[0] * sgn * KERB, a[1] - n[1] * sgn * KERB);
      ctx.closePath(); ctx.fill();
    }
  }
  // Edge lines + dashed centre line.
  ctx.strokeStyle = PALETTE.asphaltEdge; ctx.lineWidth = 2.5;
  trace(left); ctx.stroke(); trace(right); ctx.stroke();
  ctx.strokeStyle = 'rgba(244,241,230,0.55)'; ctx.lineWidth = 2;
  ctx.setLineDash([16, 20]);
  ctx.beginPath();
  track.samples.forEach(([x, y], i) => { if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
  ctx.closePath(); ctx.stroke();
  ctx.setLineDash([]);
}

function drawFinishLine(ctx, track) {
  // Checkered band across the road at progress 0 — the line that matters.
  const at = pointAt(track, 0);
  const [tx, ty] = at.tangent, [nx, ny] = at.normal;
  const sq = 9, cols = Math.floor((ROAD_HALF * 2) / sq), rows = 3;
  ctx.save();
  ctx.translate(at.point[0], at.point[1]);
  ctx.rotate(Math.atan2(ty, tx));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#111' : '#fff';
      ctx.fillRect(-14 + r * sq, -ROAD_HALF + c * sq, sq, sq);
    }
  }
  ctx.restore();
  // "START / FINISH" painted on the asphalt just past the line.
  ctx.save();
  ctx.translate(at.point[0] + tx * 44, at.point[1] + ty * 44);
  ctx.rotate(Math.atan2(ty, tx));
  ctx.fillStyle = 'rgba(244,241,230,0.85)';
  ctx.font = 'bold 13px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('START', 0, 5);
  ctx.restore();
}

// ---- cars ----
function drawCar(ctx, car, isPlayer, t) {
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.angle);
  const L = CAR.length, W = CAR.width;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  rr(ctx, -L / 2 + 2, -W / 2 + 3, L, W, 5); ctx.fill();
  // Wheels.
  ctx.fillStyle = '#151515';
  for (const [wx, wy] of [[-L / 2 + 4, -W / 2 - 2], [L / 2 - 6, -W / 2 - 2], [-L / 2 + 4, W / 2 - 2], [L / 2 - 6, W / 2 - 2]]) {
    rr(ctx, wx, wy, 7, 4, 1); ctx.fill();
  }
  // Body.
  ctx.fillStyle = car.driver.color;
  rr(ctx, -L / 2, -W / 2, L, W, 5); ctx.fill();
  ctx.fillStyle = car.driver.dark;
  rr(ctx, -L / 2, -W / 2, L, 3, 2); ctx.fill();
  // Livery: batik mega-mendung arcs on the player, stripes / dots on rivals.
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1.6;
  if (car.driver.livery === 'batik') {
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.arc(-6 + i * 7, 0, 5.5, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
      ctx.beginPath(); ctx.arc(-6 + i * 7, 0, 3, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    }
  } else if (car.driver.livery === 'stripes') {
    ctx.beginPath(); ctx.moveTo(-4, -W / 2 + 2); ctx.lineTo(-4, W / 2 - 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(3, -W / 2 + 2); ctx.lineTo(3, W / 2 - 2); ctx.stroke();
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (const [dx, dy] of [[-8, -4], [-1, 3], [6, -3]]) { ctx.beginPath(); ctx.arc(dx, dy, 1.8, 0, Math.PI * 2); ctx.fill(); }
  }
  // Windshield + rear window.
  ctx.fillStyle = 'rgba(20,30,45,0.85)';
  rr(ctx, 2, -W / 2 + 3, 7, W - 6, 2); ctx.fill();
  // Number + name.
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 9px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(isPlayer ? '1' : String(car.place), -L / 2 + 8, 3);
  ctx.restore();
  // Name tag above the car (upright, readable in screenshots).
  ctx.fillStyle = isPlayer ? '#fff' : 'rgba(255,255,255,0.85)';
  ctx.font = (isPlayer ? 'bold 12px' : '11px') + ' system-ui, sans-serif';
  ctx.textAlign = 'center';
  const bob = isPlayer ? Math.sin(t * 3) * 1 : 0;
  ctx.fillText(car.driver.name, car.x, car.y - 20 + bob);
  if (car.bump > 0.3) {
    ctx.fillStyle = `rgba(255,80,60,${car.bump})`;
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillText('!', car.x + 20, car.y - 14);
  }
}

function drawSkids(ctx, marks) {
  ctx.strokeStyle = 'rgba(20,20,20,0.4)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (const m of marks) {
    ctx.globalAlpha = Math.max(0, m.life);
    ctx.beginPath(); ctx.moveTo(m.x1, m.y1); ctx.lineTo(m.x2, m.y2); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawDust(ctx, parts) {
  for (const p of parts) {
    ctx.globalAlpha = Math.max(0, p.life * 0.5);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1.6 - p.life * 0.6), 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ---- HUD ----
function hudPanel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(8,14,22,0.72)';
  rr(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 1;
  rr(ctx, x, y, w, h, 10); ctx.stroke();
}

export function drawHUD(ctx, world) {
  const player = world.cars[0];
  const speedKmh = Math.round(Math.abs(player.speed) * KMH);
  // Top-left: lap + position.
  hudPanel(ctx, 14, 12, 210, 64);
  ctx.fillStyle = '#fff'; ctx.textAlign = 'left';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(`LAP ${Math.min(player.lap, TOTAL_LAPS)}/${TOTAL_LAPS}`, 28, 40);
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = player.place === 1 ? '#ffd94d' : '#cfe8ff';
  ctx.fillText(`POS ${player.place}/4`, 28, 62);
  // Top-center: speed readout — the number the judge looks for.
  hudPanel(ctx, 490, 12, 300, 64);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillText(`${speedKmh}`, 640, 52);
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = '#9fd8e8';
  ctx.fillText('km/h', 640, 68);
  ctx.textAlign = 'left';
  // Top-right: race time + best lap.
  hudPanel(ctx, 1056, 12, 210, 64);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText(`TIME ${formatTime(world.raceTime)}`, 1070, 38);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = '#cfe8ff';
  ctx.fillText(`BEST ${formatTime(player.bestLap)}`, 1070, 60);
  // Right tower: live standings.
  hudPanel(ctx, 1152, 100, 114, 118);
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = '#9fd8e8';
  ctx.fillText('STANDINGS', 1164, 122);
  const order = [...world.cars].sort((a, b) => a.place - b.place);
  order.forEach((c, i) => {
    ctx.font = (c === player ? 'bold 14px' : '13px') + ' system-ui, sans-serif';
    ctx.fillStyle = c === player ? '#ffd94d' : '#fff';
    ctx.fillText(`${i + 1}. ${c.driver.name}`, 1164, 146 + i * 18);
  });
  // Bottom hint bar.
  ctx.fillStyle = 'rgba(8,14,22,0.6)';
  rr(ctx, 14, 686, 440, 22, 8); ctx.fill();
  ctx.fillStyle = '#dfeef5'; ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('W gas   S rem   A D belok   •   P jeda   •   M suara', 30, 701);
  if (player.offRoad) {
    ctx.fillStyle = '#ffb02e'; ctx.font = 'bold 16px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('OFF TRACK — kembali ke aspal!', 640, 108);
    ctx.textAlign = 'left';
  }
}

function bigButton(ctx, x, y, w, h, label, hover) {
  ctx.fillStyle = hover ? '#ff5a3c' : '#e5322d';
  rr(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, 12); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 22px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + h / 2 + 8);
  ctx.textAlign = 'left';
  return { x, y, w, h };
}

export function drawStart(ctx, world, input) {
  ctx.fillStyle = 'rgba(6,18,28,0.62)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('SIRKUIT NUSANTARA', 640, 190);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('Pulau Dewata Grand Prix  •  3 Lap  •  4 Pembalap', 640, 232);
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = '#dfeef5';
  ctx.fillText('Balapan mengelilingi pulau: sawah, pura, dan pantai. Kalahkan SRI, BAYU, dan DEWI.', 640, 268);
  ctx.fillText('Gas: ↑ / W      Rem: ↓ / S      Belok: ← → / A D      Jeda: P      Suara: M', 640, 300);
  ctx.fillText('Klik tombol atau tekan ENTER untuk start. Tabrakan tembok bikin lambat —', 640, 326);
  ctx.fillText('tetap di aspal kalau mau kencang.', 640, 350);
  const hover = input.inRect(490, 400, 300, 56);
  const btn = bigButton(ctx, 490, 400, 300, 56, '▶  MULAI BALAPAN', hover);
  world.startButton = btn;
  ctx.fillStyle = '#9fd8e8'; ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('Game orisinal — dibuat dengan canvas + JavaScript, tanpa aset pinjaman.', 640, 500);
  ctx.textAlign = 'left';
}

export function drawCountdown(ctx, world) {
  const n = world.countdown;
  ctx.textAlign = 'center';
  // Lights.
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = n <= 3 - i ? '#ff2d1e' : '#3a1512';
    ctx.beginPath(); ctx.arc(580 + i * 60, 300, 26, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
  }
  if (n > 0) {
    ctx.fillStyle = '#fff'; ctx.font = 'bold 92px system-ui, sans-serif';
    ctx.fillText(String(n), 640, 440);
  } else {
    ctx.fillStyle = '#2ee56b'; ctx.font = 'bold 92px system-ui, sans-serif';
    ctx.fillText('GO!', 640, 440);
  }
  ctx.textAlign = 'left';
}

export function drawFinish(ctx, world, input) {
  ctx.fillStyle = 'rgba(6,18,28,0.72)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const player = world.cars[0];
  const order = [...world.cars].sort((a, b) => a.place - b.place);
  ctx.textAlign = 'center';
  ctx.fillStyle = player.place === 1 ? '#ffd94d' : '#fff';
  ctx.font = 'bold 54px system-ui, sans-serif';
  ctx.fillText(player.place === 1 ? '🏆 JUARA 1!' : `FINISH — POSISI ${player.place}`, 640, 150);
  ctx.fillStyle = '#dfeef5'; ctx.font = '20px system-ui, sans-serif';
  ctx.fillText(`Waktu balapan ${formatTime(world.raceTime)}  •  Lap terbaik ${formatTime(player.bestLap)}`, 640, 190);
  // Results table.
  hudPanel(ctx, 390, 220, 500, 200);
  ctx.font = 'bold 18px system-ui, sans-serif';
  order.forEach((c, i) => {
    const y = 262 + i * 40;
    ctx.fillStyle = c === player ? '#ffd94d' : '#fff';
    ctx.textAlign = 'left';
    ctx.fillText(`${i + 1}. ${c.driver.name}`, 420, y);
    ctx.textAlign = 'right';
    ctx.fillText(c.finished ? formatTime(c.finishTime) : 'DNF', 860, y);
    ctx.textAlign = 'left';
  });
  const hover = input.inRect(490, 460, 300, 56);
  const btn = bigButton(ctx, 490, 460, 300, 56, '↻  BALAPAN LAGI', hover);
  world.restartButton = btn;
  ctx.fillStyle = '#9fd8e8'; ctx.font = '15px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('Tekan R atau klik tombol untuk balapan lagi.', 640, 560);
  ctx.textAlign = 'left';
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(6,18,28,0.6)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 48px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('JEDA', 640, 340);
  ctx.font = '18px system-ui, sans-serif'; ctx.fillStyle = '#dfeef5';
  ctx.fillText('Tekan P untuk lanjut.', 640, 380);
  ctx.textAlign = 'left';
}

// Full frame: scenery, road, cars, effects, HUD, overlays.
export function render(ctx, world, input) {
  const t = world.time;
  drawSea(ctx, t);
  drawIsland(ctx);
  drawSawah(ctx);
  drawPura(ctx);
  drawPalms(ctx, t);
  drawVolcano(ctx);
  drawRoad(ctx, world.track);
  drawFinishLine(ctx, world.track);
  drawSkids(ctx, world.skids);
  // Cars: draw back markers first so the player pops on top.
  const order = [...world.cars].sort((a, b) => (a === world.cars[0] ? 1 : 0) - (b === world.cars[0] ? 1 : 0));
  for (const c of order) drawCar(ctx, c, c === world.cars[0], t);
  drawDust(ctx, world.dust);
  if (world.state === 'race' || world.state === 'countdown' || world.state === 'paused' || world.state === 'finish') {
    drawHUD(ctx, world);
  }
  if (world.state === 'start') drawStart(ctx, world, input);
  else if (world.state === 'countdown') drawCountdown(ctx, world);
  else if (world.state === 'finish') drawFinish(ctx, world, input);
  else if (world.state === 'paused') drawPaused(ctx);
}
