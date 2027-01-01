// Short non-musical interface effects. A user gesture starts audio.
let effects;
function fx(kind) {
  if (!window.AudioContext || !profile.sound || document.hidden) return;
  try {
    effects ??= new AudioContext();
    const a = effects;
    if (a.state === "suspended") a.resume().catch(() => {});
    const t = a.currentTime,
      g = a.createGain(),
      o = a.createOscillator();
    const [start, end, duration] = {
      tap: [510, 330, 0.045],
      flame: [120, 48, 0.23],
      set: [230, 70, 0.13],
      nav: [330, 520, 0.07],
    }[kind];
    o.type = kind === "set" ? "triangle" : "sine";
    o.frequency.setValueAtTime(start, t);
    o.frequency.exponentialRampToValueAtTime(end, t + duration);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.08, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, t + duration);
    o.connect(g).connect(a.destination);
    o.start(t);
    o.stop(t + duration);
  } catch {}
}
function switchSfx() {
  profile.sound = !profile.sound;
  save();
  render();
  fx("nav");
}
document.addEventListener(
  "click",
  (e) => {
    const b = e.target.closest("button");
    if (!b || b.matches(".audio,.set button")) return;
    fx(b.matches(".hearth") ? "flame" : b.closest("nav") ? "nav" : "tap");
  },
  true,
);
// Sparse wood pops at the hearth. Stop when muted, hidden or out of camp.
function crackle() {
  if (
    !effects ||
    effects.state !== "running" ||
    document.hidden ||
    modal.open ||
    !profile.sound ||
    !$("woods")
  )
    return;
  const a = effects,
    n = Math.floor(a.sampleRate * (0.035 + Math.random() * 0.04)),
    b = a.createBuffer(1, n, a.sampleRate),
    d = b.getChannelData(0);
  for (let i = 0; i < n; i++)
    d[i] = (Math.random() - 0.5) * Math.exp((-8 * i) / n) * 0.14;
  const s = a.createBufferSource(),
    f = a.createBiquadFilter();
  f.type = "lowpass";
  f.frequency.value = 1300 + Math.random() * 2000;
  s.buffer = b;
  s.connect(f).connect(a.destination);
  s.start();
}
setInterval(() => {
  if (Math.random() < 0.48) crackle();
}, 580);
