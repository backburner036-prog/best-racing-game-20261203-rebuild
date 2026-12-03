// Sirkuit Nusantara — audio: everything synthesised with WebAudio.
// No audio files, no network. Engine hum follows speed; beeps, skids, chimes.
export function createAudio() {
  let ctx = null, engineOsc = null, engineGain = null, muted = false;
  let skidSrc = null, skidGain = null;

  function ensure() {
    if (ctx) return true;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch { return false; }
    // Engine: two detuned saws through a lowpass.
    engineOsc = ctx.createOscillator();
    engineOsc.type = 'sawtooth';
    engineOsc.frequency.value = 55;
    const osc2 = ctx.createOscillator();
    osc2.type = 'square'; osc2.frequency.value = 28;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    const filt = ctx.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 900;
    engineOsc.connect(filt); osc2.connect(filt); filt.connect(engineGain); engineGain.connect(ctx.destination);
    engineOsc.start(); osc2.start();
    // Skid: looped white noise, gain 0 until sliding.
    const len = ctx.sampleRate * 0.5;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    skidSrc = ctx.createBufferSource(); skidSrc.buffer = buf; skidSrc.loop = true;
    const band = ctx.createBiquadFilter(); band.type = 'bandpass'; band.frequency.value = 1100; band.Q.value = 0.8;
    skidGain = ctx.createGain(); skidGain.gain.value = 0;
    skidSrc.connect(band); band.connect(skidGain); skidGain.connect(ctx.destination);
    skidSrc.start();
    return true;
  }
  function resume() { if (ensure() && ctx.state === 'suspended') ctx.resume(); }
  function beep(freq, dur = 0.12, vol = 0.25, when = 0) {
    if (!ensure() || muted) return;
    const t = ctx.currentTime + when;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(ctx.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }
  return {
    unlock() { resume(); },
    toggleMute() { muted = !muted; if (engineGain) engineGain.gain.value = 0; return muted; },
    get muted() { return muted; },
    engine(speedNorm, racing) {
      if (!ensure() || muted) return;
      const target = racing ? 0.05 + speedNorm * 0.11 : 0;
      engineGain.gain.setTargetAtTime(target, ctx.currentTime, 0.08);
      engineOsc.frequency.setTargetAtTime(55 + speedNorm * 165, ctx.currentTime, 0.08);
    },
    skid(amount) {
      if (!ensure() || muted) return;
      skidGain.gain.setTargetAtTime(Math.min(0.12, amount * 0.14), ctx.currentTime, 0.05);
    },
    countBeep(final) { beep(final ? 880 : 440, final ? 0.35 : 0.14, 0.3); },
    chime() { beep(660, 0.1, 0.22); beep(990, 0.16, 0.22, 0.09); },
    bump() { beep(120, 0.08, 0.3); },
    finish() { [523, 659, 784, 1046].forEach((f, i) => beep(f, 0.22, 0.25, i * 0.12)); },
  };
}
