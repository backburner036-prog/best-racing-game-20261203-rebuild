// Sirkuit Nusantara — config: one place for every tunable number.
// A top-down island-circuit racer: 3 laps, 3 AI rivals, batik-liveried cars.
export const VIEW = { w: 1280, h: 720 };
export const TOTAL_LAPS = 3;
export const ROAD_HALF = 36; // half width of the asphalt, px
export const KERB = 6;

// Closed-loop centreline control points (world = screen coords, 1280x720).
// Shape: long top straight (start/finish), fast sweepers right, a hairpin
// bottom-left, a kinked infield — a track you remember after one look.
export const TRACK_POINTS = [
  [340, 140], [640, 105], [920, 140], [1060, 260],
  [1000, 430], [1080, 540], [880, 610], [640, 560],
  [520, 640], [300, 600], [170, 480], [140, 300], [210, 190],
];
export const TRACK_SAMPLES = 720;

// Car physics (px, seconds).
export const CAR = {
  length: 30,
  width: 16,
  accel: 300,      // px/s^2
  brake: 520,
  reverseMax: 130,
  drag: 0.55,      // 1/s on asphalt
  offDrag: 2.6,    // 1/s on grass/sand
  offMax: 150,     // top speed off the road
  turnRate: 2.9,   // rad/s at full lock, scaled by speed
  grip: 9.0,
};
export const KMH = 0.55; // px/s -> km/h shown on the HUD

// The four cars. Player is first; the rest are AI rivals.
export const DRIVERS = [
  { name: 'KAMU', color: '#e5322d', dark: '#8f130f', livery: 'batik', ai: false },
  { name: 'SRI',  color: '#f2b705', dark: '#8a6500', livery: 'stripes', ai: true, skill: 0.985 },
  { name: 'BAYU', color: '#2470e0', dark: '#123a7d', livery: 'stripes', ai: true, skill: 0.955 },
  { name: 'DEWI', color: '#1fae5f', dark: '#0a5c2e', livery: 'dots', ai: true, skill: 0.925 },
];

// Colours of the island (Nusantara palette).
export const PALETTE = {
  seaDeep: '#0b5e7a',
  sea: '#0e7d9e',
  seaLight: '#17a2c2',
  sand: '#e8d29a',
  sandDark: '#d9bf7e',
  grass: '#4d9b3f',
  grassDark: '#3d7f31',
  sawah: '#7cc24a',
  sawahWater: '#9fd8e8',
  asphalt: '#3a3f4a',
  asphaltEdge: '#f4f1e6',
  kerbRed: '#d8352a',
  kerbWhite: '#f4f1e6',
  templeRoof: '#8a4b2d',
  templeWall: '#e6dcc3',
  palm: '#2f7d2a',
  rock: '#8d8578',
};
