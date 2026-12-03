// Sirkuit Nusantara — renderer: pulau, aspal, mobil, HUD, dan layar.
// Semua gambar digambar langsung di canvas 2D, tanpa aset luar.
import { VIEW, TOTAL_LAPS, ROAD_HALF, KERB, PALETTE, CAR, KMH } from './config.js';
import { pointAt, roadEdges } from './track.js';
import { formatTime } from './physics.js';

export const START_BTN = { x: 500, y: 398, w: 280, h: 60 };
export const AGAIN_BTN = { x: 500, y: 560, w: 280, h: 60 };

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// Palem, sawah, dan gunung: posisi tetap supaya tiap frame sama persis.
const PALMS = [
  [64, 430, 1.0], [1222, 128, 1.1], [1150, 652, 0.9], [86, 648, 1.0],
  [1236, 430, 0.9], [300, 66, 0.85], [980, 84, 0.9], [60, 210, 0.8],
];
const SAWAH = { x: 560, y: 300, w: 150, h: 84 };
const PEAKS = [[70, 92, 52], [128, 66, 40]];

function trace(ctx, pts, close = false) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  if (close) ctx.closePath();
}

function roundBox(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h) {
  roundBox(ctx, x, y, w, h, 10);
  ctx.fillStyle = 'rgba(7, 17, 25, 0.74)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function label(ctx, text, x, y, size, color, weight = '700', align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(text, x, y);
}

// ---- pulau ----

function paintIsland(ctx) {
  const sea = ctx.createLinearGradient(0, 0, VIEW.w, VIEW.h);
  sea.addColorStop(0, PALETTE.seaDeep);
  sea.addColorStop(0.55, PALETTE.sea);
  sea.addColorStop(1, PALETTE.seaLight);
  ctx.fillStyle = sea;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);

  // Garis pantai: cincin pasir di sekeliling pulau.
  ctx.beginPath();
  ctx.ellipse(620, 372, 588, 302, 0, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.sand;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(620, 372, 572, 288, 0, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.grass;
  ctx.fill();

  // Rumpun rumput gelap supaya daratan tidak rata.
  ctx.fillStyle = PALETTE.grassDark;
  for (const [x, y, r] of [[330, 330, 46], [900, 330, 52], [640, 470, 40], [470, 180, 34]]) {
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.62, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sawah terasering: petak hijau muda berundak dengan genangan air.
  ctx.fillStyle = PALETTE.sawah;
  for (let i = 0; i < 3; i++) {
    const y = SAWAH.y + i * 28;
    roundBox(ctx, SAWAH.x + i * 8, y, SAWAH.w - i * 16, 22, 8);
    ctx.fill();
  }
  ctx.strokeStyle = PALETTE.sawahWater;
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    const y = SAWAH.y + i * 28 + 11;
    ctx.beginPath();
    ctx.moveTo(SAWAH.x + 14 + i * 8, y);
    ctx.lineTo(SAWAH.x + SAWAH.w - 14 - i * 8, y);
    ctx.stroke();
  }

  // Pura meru di tengah pulau: dinding + tiga atap bertingkat.
  const px = 420, py = 300;
  ctx.fillStyle = PALETTE.templeWall;
  ctx.fillRect(px - 26, py - 6, 52, 30);
  ctx.fillStyle = PALETTE.templeRoof;
  for (let i = 0; i < 3; i++) {
    const w = 58 - i * 12, y = py - 10 - i * 16;
    ctx.beginPath();
    ctx.moveTo(px - w / 2, y);
    ctx.lineTo(px + w / 2, y);
    ctx.lineTo(px + w / 2 - 7, y - 13);
    ctx.lineTo(px - w / 2 + 7, y - 13);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#5a3a22';
  ctx.fillRect(px - 5, py + 10, 10, 14);

  // Gunung di sudut kiri atas, salju di puncak.
  for (const [gx, gy, gs] of PEAKS) {
    ctx.fillStyle = PALETTE.rock;
    ctx.beginPath();
    ctx.moveTo(gx - gs, gy + gs * 0.7);
    ctx.lineTo(gx, gy - gs * 0.7);
    ctx.lineTo(gx + gs, gy + gs * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f4f1e6';
    ctx.beginPath();
    ctx.moveTo(gx - gs * 0.28, gy - gs * 0.28);
    ctx.lineTo(gx, gy - gs * 0.7);
    ctx.lineTo(gx + gs * 0.28, gy - gs * 0.28);
    ctx.lineTo(gx, gy - gs * 0.05);
    ctx.closePath();
    ctx.fill();
  }

  // Palem di tepi pulau: batang miring + lima pelepah.
  for (const [x, y, s] of PALMS) {
    ctx.strokeStyle = '#6d4a26';
    ctx.lineWidth = 4 * s;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 6 * s, y - 18 * s, x + 12 * s, y - 30 * s);
    ctx.stroke();
    ctx.strokeStyle = PALETTE.palm;
    ctx.lineWidth = 3 * s;
    for (let a = 0; a < 5; a++) {
      const ang = -Math.PI * 0.15 - a * Math.PI * 0.18;
      ctx.beginPath();
      ctx.moveTo(x + 12 * s, y - 30 * s);
      ctx.quadraticCurveTo(
        x + 12 * s + Math.cos(ang) * 20 * s, y - 30 * s + Math.sin(ang) * 14 * s,
        x + 12 * s + Math.cos(ang) * 30 * s, y - 30 * s + Math.sin(ang) * 26 * s,
      );
      ctx.stroke();
    }
  }
}

// ---- jalan ----

function paintRoad(ctx, track) {
  const { left, right } = roadEdges(track);

  // Badan aspal: kiri maju, kanan mundur, tutup jadi satu poligon.
  trace(ctx, [...left, ...right.slice().reverse()], true);
  ctx.fillStyle = PALETTE.asphalt;
  ctx.fill();

  // Garis tepi putih.
  for (const edge of [left, right]) {
    trace(ctx, edge);
    ctx.strokeStyle = PALETTE.asphaltEdge;
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  // Kerb merah-putih: dasar merah, lalu segmen putih putus-putus di atasnya.
  for (const edge of [left, right]) {
    trace(ctx, edge);
    ctx.strokeStyle = PALETTE.kerbRed;
    ctx.lineWidth = KERB + 2;
    ctx.stroke();
    trace(ctx, edge);
    ctx.strokeStyle = PALETTE.kerbWhite;
    ctx.lineWidth = KERB + 2;
    ctx.setLineDash([16, 16]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Garis tengah putus-putus.
  trace(ctx, track.samples);
  ctx.strokeStyle = 'rgba(244, 241, 230, 0.75)';
  ctx.lineWidth = 2;
  ctx.setLineDash([18, 24]);
  ctx.stroke();
  ctx.setLineDash([]);

  // Garis start/finish kotak-kotak + tulisan START di aspal.
  const at = pointAt(track, 0);
  const tx = at.tangent, nx = at.normal;
  const cols = 8, rows = 2, cell = (ROAD_HALF * 2) / cols;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const along = (r - 0.5) * cell;
      const across = -ROAD_HALF + c * cell;
      const cx = at.point[0] + tx[0] * along + nx[0] * across;
      const cy = at.point[1] + tx[1] * along + nx[1] * across;
      ctx.fillStyle = (r + c) % 2 === 0 ? '#111111' : '#f4f1e6';
      ctx.save();
      ctx.translate(cx + (tx[0] * cell) / 2, cy + (tx[1] * cell) / 2);
      ctx.rotate(Math.atan2(tx[1], tx[0]));
      ctx.fillRect(-cell / 2, -cell / 2, cell, cell);
      ctx.restore();
    }
  }
  const sp = pointAt(track, 0.03);
  ctx.save();
  ctx.translate(sp.point[0], sp.point[1]);
  ctx.rotate(Math.atan2(sp.tangent[1], sp.tangent[0]));
  ctx.font = '800 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(17, 17, 17, 0.85)';
  ctx.strokeText('START', 0, 9);
  label(ctx, 'START', 0, 9, 26, 'rgba(244, 241, 230, 0.9)', '800', 'center');
  ctx.restore();
}

function paintSkids(ctx, world) {
  ctx.lineCap = 'round';
  for (const s of world.skids) {
    ctx.strokeStyle = `rgba(20, 20, 24, ${0.45 * s.life})`;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(s.x1, s.y1);
    ctx.lineTo(s.x2, s.y2);
    ctx.stroke();
  }
  ctx.lineCap = 'butt';
}

function paintDust(ctx, world) {
  for (const d of world.dust) {
    ctx.fillStyle = `rgba(222, 200, 150, ${0.5 * d.life})`;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r * (1.6 - d.life * 0.6), 0, Math.PI * 2);
    ctx.fill();
  }
}

// ---- mobil ----

function paintCar(ctx, car) {
  const d = car.driver;
  ctx.save();
  ctx.translate(car.x, car.y);
  // Bayangan.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
  ctx.beginPath();
  ctx.ellipse(2, 4, CAR.length * 0.55, CAR.width * 0.62, car.angle, 0, Math.PI * 2);
  ctx.fill();
  ctx.rotate(car.angle);

  // Roda.
  ctx.fillStyle = '#16181c';
  for (const [wx, wy] of [[-10, -9], [10, -9], [-10, 9], [10, 9]]) {
    ctx.fillRect(wx - 4, wy - 3, 8, 6);
  }

  // Bodi.
  roundBox(ctx, -CAR.length / 2, -CAR.width / 2, CAR.length, CAR.width, 5);
  ctx.fillStyle = d.color;
  ctx.fill();
  ctx.strokeStyle = d.dark;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Livery sesuai pembalap.
  ctx.fillStyle = d.dark;
  if (d.livery === 'batik') {
    // Mega mendung: tiga lengkung awan di atas bodi.
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 2;
    for (const oy of [-4, 0, 4]) {
      ctx.beginPath();
      ctx.arc(-2, oy, 4.5, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();
    }
  } else if (d.livery === 'stripes') {
    ctx.fillRect(-CAR.length / 2 + 3, -2.5, CAR.length - 6, 5);
  } else {
    for (const ox of [-8, 0, 8]) {
      ctx.beginPath();
      ctx.arc(ox, 0, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Kaca depan + belakang.
  ctx.fillStyle = 'rgba(16, 24, 34, 0.85)';
  ctx.fillRect(6, -6, 5, 12);
  ctx.fillRect(-12, -6, 4, 12);

  // Kilau tabrakan.
  if (car.bump > 0.5) {
    roundBox(ctx, -CAR.length / 2 - 2, -CAR.width / 2 - 2, CAR.length + 4, CAR.width + 4, 7);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();

  // Nama di atas mobil, selalu tegak.
  ctx.save();
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.7)';
  ctx.strokeText(d.name, car.x, car.y - 16);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(d.name, car.x, car.y - 16);
  ctx.restore();
}

// ---- HUD ----

export function drawHUD(ctx, world, track) {
  const cars = world.cars;
  const p = cars[0];
  const ordered = [...cars].sort((a, b) => a.place - b.place);
  const leader = ordered[0];

  // LAP + POS kiri atas.
  panel(ctx, 16, 14, 150, 64);
  label(ctx, 'LAP', 30, 36, 13, '#f2b705', '800');
  label(ctx, `${Math.min(p.lap, TOTAL_LAPS)} / ${TOTAL_LAPS}`, 30, 64, 28, '#ffffff', '800');
  panel(ctx, 16, 86, 150, 52);
  label(ctx, `POS ${p.place}/4`, 30, 120, 26, p.place === 1 ? '#f2b705' : '#ffffff', '800');

  // SPEED raksasa tengah atas.
  panel(ctx, 490, 14, 300, 64);
  const kmh = Math.round(Math.abs(p.speed) * KMH);
  label(ctx, String(kmh), 640, 62, 42, '#ffffff', '800', 'center');
  label(ctx, 'km/h', 722, 62, 16, '#c9d4d8', '700', 'center');

  // TIME + BEST LAP kanan atas.
  panel(ctx, 978, 14, 286, 64);
  label(ctx, `TIME  ${formatTime(world.raceTime)}`, 994, 40, 19, '#ffffff', '700');
  label(ctx, `BEST  ${formatTime(p.bestLap)}`, 994, 66, 19, '#f2b705', '700');

  // KLASEMEN kanan.
  panel(ctx, 978, 86, 286, 138);
  label(ctx, 'KLASEMEN', 994, 110, 13, '#c9d4d8', '800');
  ordered.forEach((c, i) => {
    const y = 134 + i * 22;
    label(ctx, String(c.place), 994, y, 16, '#ffffff', '800');
    ctx.fillStyle = c.driver.color;
    ctx.fillRect(1014, y - 12, 12, 12);
    label(ctx, c.driver.name, 1034, y, 16, '#ffffff', '700');
    let gap = '—';
    if (c !== leader) {
      const sec = (leader.totalDist - c.totalDist) / 280;
      gap = `+${Math.max(0, sec).toFixed(1)}`;
    }
    label(ctx, gap, 1248, y, 15, '#c9d4d8', '700', 'right');
  });

  // Petunjuk kontrol bawah kiri.
  label(ctx, '↑/W gas · ↓/S rem · ←/→ belok · P jeda · R ulang · M suara', 16, 706, 14, 'rgba(255,255,255,0.85)', '600');

  // Peringatan keluar aspal.
  if (p.offRoad && world.state === 'race' && Math.floor(world.time * 3) % 2 === 0) {
    label(ctx, 'KELUAR ASPAL — GAS BERAT!', VIEW.w / 2, 690, 22, '#ff5a4d', '800', 'center');
  }
}

// ---- layar ----

export function drawStart(ctx, world) {
  ctx.fillStyle = 'rgba(4, 16, 26, 0.62)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 4;
  label(ctx, 'SIRKUIT NUSANTARA', VIEW.w / 2, 178, 66, '#f2b705', '800', 'center');
  ctx.restore();
  label(ctx, 'PULAU DEWATA GRAND PRIX', VIEW.w / 2, 222, 24, '#ffffff', '700', 'center');

  label(ctx, '3 lap · kejar 3 rival AI dari posisi 4', VIEW.w / 2, 292, 20, '#ffffff', '600', 'center');
  label(ctx, 'Gas sebelum tikungan, rem sebelum belokan', VIEW.w / 2, 322, 20, '#ffffff', '600', 'center');
  label(ctx, 'Tetap di aspal — rumput dan pasir bikin lambat', VIEW.w / 2, 352, 20, '#ffffff', '600', 'center');

  roundBox(ctx, START_BTN.x, START_BTN.y, START_BTN.w, START_BTN.h, 12);
  ctx.fillStyle = '#1fae5f';
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  label(ctx, 'MULAI BALAPAN', VIEW.w / 2, START_BTN.y + 39, 26, '#ffffff', '800', 'center');
  label(ctx, 'klik tombol atau tekan Enter', VIEW.w / 2, START_BTN.y + 88, 15, 'rgba(255,255,255,0.8)', '600', 'center');

  label(ctx, 'KAMU merah batik · SRI kuning · BAYU biru · DEWI hijau', VIEW.w / 2, 560, 15, 'rgba(255,255,255,0.75)', '600', 'center');
}

export function drawCountdown(ctx, world) {
  // Tiga lampu merah di atas angka.
  for (let i = 0; i < 3; i++) {
    const lit = Math.floor(3 - world.countT) > i;
    ctx.beginPath();
    ctx.arc(604 + i * 36, 108, 15, 0, Math.PI * 2);
    ctx.fillStyle = lit ? '#ff2e1f' : 'rgba(255,255,255,0.25)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  const n = Math.ceil(world.countT);
  const text = world.countT < 0.6 ? 'GO!' : String(clamp(n, 1, 3));
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 6;
  label(ctx, text, VIEW.w / 2, 400, 150, world.countT < 0.6 ? '#1fae5f' : '#ffffff', '800', 'center');
  ctx.restore();
}

function paintResults(ctx, world) {
  ctx.fillStyle = 'rgba(4, 16, 26, 0.66)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const p = world.cars[0];
  const title = p.place === 1 ? 'JUARA 1!' : `FINISH — POS ${p.place}/4`;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 4;
  label(ctx, title, VIEW.w / 2, 150, 58, p.place === 1 ? '#f2b705' : '#ffffff', '800', 'center');
  ctx.restore();

  panel(ctx, 390, 190, 500, 300);
  label(ctx, 'HASIL BALAPAN', 640, 226, 16, '#c9d4d8', '800', 'center');
  const ordered = [...world.cars].sort((a, b) => a.place - b.place);
  ordered.forEach((c, i) => {
    const y = 268 + i * 52;
    label(ctx, String(c.place), 420, y, 24, c.place === 1 ? '#f2b705' : '#ffffff', '800');
    ctx.fillStyle = c.driver.color;
    ctx.fillRect(452, y - 18, 16, 16);
    label(ctx, c.driver.name, 480, y, 22, '#ffffff', '700');
    label(ctx, `WAKTU  ${formatTime(c.finishTime)}`, 640, y, 18, '#ffffff', '600', 'center');
    label(ctx, `BEST  ${formatTime(c.bestLap)}`, 860, y, 18, '#f2b705', '700', 'right');
  });

  roundBox(ctx, AGAIN_BTN.x, AGAIN_BTN.y, AGAIN_BTN.w, AGAIN_BTN.h, 12);
  ctx.fillStyle = '#1fae5f';
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  label(ctx, 'BALAPAN LAGI (R)', VIEW.w / 2, AGAIN_BTN.y + 39, 24, '#ffffff', '800', 'center');
}

function paintPaused(ctx) {
  ctx.fillStyle = 'rgba(4, 16, 26, 0.55)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  label(ctx, 'JEDA', VIEW.w / 2, 360, 64, '#ffffff', '800', 'center');
  label(ctx, 'tekan P untuk lanjut · R untuk ulang', VIEW.w / 2, 400, 20, 'rgba(255,255,255,0.85)', '600', 'center');
}

export function render(ctx, world, track) {
  paintIsland(ctx);
  paintRoad(ctx, track);
  paintSkids(ctx, world);
  paintDust(ctx, world);
  for (const car of world.cars) paintCar(ctx, car);
  if (world.state === 'start') {
    drawStart(ctx, world);
    return;
  }
  drawHUD(ctx, world, track);
  if (world.state === 'countdown') drawCountdown(ctx, world);
  else if (world.state === 'paused') paintPaused(ctx);
  else if (world.state === 'finish') paintResults(ctx, world);
}
