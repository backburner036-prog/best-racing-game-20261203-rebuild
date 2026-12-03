// Sirkuit Nusantara — input: keyboard (arrows / WASD) + mouse (menus, buttons).
// Exposes a live state object; main.js reads edges (justPressed) for menus.
export function createInput(canvas) {
  const keys = new Set();
  const state = {
    up: false, down: false, left: false, right: false,
    mouseX: 0, mouseY: 0, clicked: false, clickX: 0, clickY: 0,
    justPressed: new Set(), // keys pressed since last consume
  };
  const KEYMAP = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
  };
  function sync() {
    state.up = keys.has('up'); state.down = keys.has('down');
    state.left = keys.has('left'); state.right = keys.has('right');
  }
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    const name = KEYMAP[e.code];
    if (name) { if (!keys.has(name)) state.justPressed.add(name); keys.add(name); sync(); }
    else state.justPressed.add(e.code);
  });
  window.addEventListener('keyup', (e) => {
    const name = KEYMAP[e.code];
    if (name) { keys.delete(name); sync(); }
  });
  function mousePos(e) {
    const r = canvas.getBoundingClientRect();
    state.mouseX = (e.clientX - r.left) * (canvas.width / r.width);
    state.mouseY = (e.clientY - r.top) * (canvas.height / r.height);
  }
  canvas.addEventListener('mousemove', mousePos);
  canvas.addEventListener('mousedown', (e) => {
    mousePos(e);
    // Latched: the frame loop consumes it; mouseup must NOT clear it first.
    state.clicked = true; state.clickX = state.mouseX; state.clickY = state.mouseY;
  });
  state.consumeClick = () => {
    const c = state.clicked;
    state.clicked = false;
    return c ? { x: state.clickX, y: state.clickY } : null;
  };
  state.pressed = (code) => {
    const hit = state.justPressed.has(code);
    if (hit) state.justPressed.delete(code);
    return hit;
  };
  state.clearEdges = () => state.justPressed.clear();
  state.inRect = (x, y, w, h) => state.mouseX >= x && state.mouseX <= x + w && state.mouseY >= y && state.mouseY <= y + h;
  return state;
}
