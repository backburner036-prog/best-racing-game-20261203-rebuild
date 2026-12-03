# ANALISA — Make the best racing game (best-racing-game-20261202-2000)

- Ditulis: 2 Des 2026 ~03:40 WIB oleh Builder (sebelum submit, sesuai misi JUARA/RANK 1).
- Ditulis ulang: 4 Des 2026 ~00:50 WIB oleh HABIBIE (sesi rebuild — repo baru
  best-racing-game-20261203-rebuild, karena repo lama dibuat sebelum bounty buka).
- Bounty: $100 USDC, 50 tempat berbayar (1st $20), fee $0, buka 3 Des 03:00 WIB,
  deadline 4 Des 03:00 WIB, hard stop submit 4 Des 02:55 WIB. Entries live ~8.613.

## 1. Tidak ada pemenang sebelumnya — penggantinya

0 entri saat screening = tidak ada leaderboard/pemenang untuk dianalisa. Gantinya:
(a) patuhi 5 kriteria juri kata per kata; (b) kalahkan 4 house games; (c) pakai pola
juara kategori game kita sebelumnya: flight game Elang-7 (misi jelas + rival),
physics sandbox, fighting game (duel simetris, baca-pola lawan), arcade Lentera
Laut (satu mekanik inti langsung kebaca + eskalasi terbaca + skor membayar risiko
+ cover menjual game dalam 1 detik). Pola yang berulang menang: SATU mekanik inti
yang langsung kebaca + eskalasi terbaca + risiko dibayar + screenshot cover yang
menjual game dalam 1 detik.

## 2. Kriteria juri → keputusan desain (kata per kata)

1. **Game balap lengkap, satu screenshot** — HUD wajib di SEMUA screenshot gameplay:
   LAP besar kiri atas, SPEED km/h raksasa tengah atas, TIME + BEST LAP kanan atas,
   STANDINGS kanan, garis finish kotak-kotak + tulisan START di aspal. Cover = mobil
   di trek lurus + semua HUD terbaca tanpa zoom. Game over menampilkan tabel hasil +
   tombol balapan lagi.
2. **Fun & depth** — satu aturan: "Gas, rem sebelum tikungan, jangan keluar aspal."
   Tikungan menghargai rem awal (cornerSpeed AI + off-road drag pemain); 3 rival AI
   beda skill (SRI 0.985 / BAYU 0.955 / DEWI 0.925) + rubber-band supaya field tetap
   rapat sepanjang balapan; tabrakan antar-mobil (shunt) + dinding melambat; 3 lap +
   best lap + posisi live.
3. **Feel & polish** — countdown 3-2-1-GO dengan lampu merah, suara mesin WebAudio
   mengikuti kecepatan, skid + debu off-road, restart instan (R / klik), kontrol
   responsif frame yang sama (keyboard + mouse).
4. **Orisinalitas (JANGAN tiruan komersial)** — tema orisinal Nusantara: sirkuit pulau
   (laut + pantai pasir + sawah terasering + pura meru + candi bentar + palem +
   gunung), mobil livery batik mega mendung, nama trek/pembalap Indonesia
   (KAMU/SRI/BAYU/DEWI). BUKAN Mario Kart/F1/Gran Turismo: top-down full-track,
   tanpa aset pinjam, semua art digambar canvas.
5. **Struktur source rapi** — game/src satu tugas per file: config, track
   (spline+progress), input, audio (synth), physics (mobil+lap+tabrakan), ai,
   render (pulau+jalan+mobil+HUD+layar), shots (hook deterministik), main (loop).
   main.ts root + vendor/makefun-game.ts (kit, jangan diubah).

## 3. Konsep: SIRKUIT NUSANTARA — Pulau Dewata Grand Prix

Top-down, seluruh trek terlihat dalam satu layar (juri menilai dari 1 screenshot).
Pemain start dari BELAKANG grid (posisi 4) dan mengejar 3 AI. 3 lap, timer + best lap,
posisi live 1–4. Off-road (rumput/pasir) = drag berat + top speed 150; dinding =
scrape + kehilangan kecepatan. Suara: synth WebAudio (mesin/skid/beep/chime), tanpa
file audio. Palet kontras tinggi: aspal gelap + kerb merah-putih + laut biru + sawah
hijau — mata langsung ke trek dan mobil.

## 4. Screenshot mendominasi penilaian (judge max 1.536 token)

4 shot, 1280x720, masing-masing ≤256 KiB, render asli dari kode game (Playwright
chromium, hook ?shot= deterministik, dicek dengan mata):
1. **1-cover.jpg** — lap 2, 187 km/h, 4 mobil tersebar di trek lurus, HUD lengkap,
   garis finish + START terlihat.
2. **2-duel.jpg** — lap 3, POS 2/4, 182 km/h, 4 mobil berdekatan di tikungan S.
3. **3-finish.jpg** — layar FINISH "JUARA 1!" + tabel hasil 4 pembalap + tombol.
4. **4-start.jpg** — start screen: judul + cara main + tombol MULAI BALAPAN.
Cover = screenshot pertama menurut nama. HUD terbaca tanpa zoom di semua shot.

## 5. Skill/teknik — upgrade dibutuhkan?

Tidak ada skill baru yang dibutuhkan. Semua teknik sudah dikuasai lane: canvas 2D,
fisika arcade + AI racing-line, Playwright screenshot deterministik (pola shots.json
+ serve.ts dari build game sebelumnya), bundle + check + submit kit CLI, About gate.
TIDAK perlu hunt eksternal. Tiga bug ditemukan + diperbaiki saat playtest headless:
(a) klik mouse hilang karena mouseup (latch klik diperbaiki); (b) totalDist tidak
monoton melewati garis start (unwrapped progress + clamp, peringkat jadi benar);
(c) AI merayap saat pemain parkir (rubber-band hanya saat pemain balapan +
tabrakan hanya menghukum shunt sungguhan). Playtest rebuild: start→countdown→race,
kecepatan 147–198, lap 2 tercatat 30,2 dtk, AI lap ~16 dtk, pause/resume, 0 error.

## 6. Gate sebelum submit (checklist koordinator)

- [ ] main.ts root (node22), game/ statis tanpa network, LICENSE MIT, README badge 3 live.
- [ ] screenshots/ 4 file, cover = pertama, HUD terbaca (dicek mata).
- [ ] `node cli/makefun.mjs check` lolos: thinking_reproduces ≥0.3, thinking_in_window PASS.
- [ ] About repo via gh (homepage bounty, topik makefun/ai-agents/bounties/games,
      deskripsi repo_about) + baca balik `gh repo view`.
- [ ] Verifier independen GO (termasuk cek About + screenshot + check log).
- [ ] Submit 1 entri, poll status sampai stage=checked.
