// Short synthesized interface effects. Reuse the audio context across taps.
let effects;
const cues = {
  tap: [740, 410, 0.09],
  flame: [480, 180, 0.25],
  set: [430, 820, 0.18],
  nav: [480, 940, 0.27],
};
function audioHelp() {
  if (!profile.sound || document.hidden || $("audioHelp")) return;
  const note = document.createElement("div");
  note.id = "audioHelp";
  note.setAttribute("role", "status");
  note.textContent =
    "Sound paused. Check media volume and Silent Mode, then tap again.";
  (modal.open ? modal : document.body).append(note);
  setTimeout(() => note.remove(), 5200);
}
async function fx(kind) {
  if (!profile.sound || document.hidden) return;
  try {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return audioHelp();
    if (!effects || effects.state === "closed") effects = new Context();
    const a = effects;
    if (kind === "nav") {
      setTimeout(() => {
        if (a.state !== "running") audioHelp();
      }, 900);
    }
    if (a.state !== "running") await a.resume();
    if (a.state !== "running" || !profile.sound || document.hidden) return;
    $("audioHelp")?.remove();
    const t = a.currentTime + 0.012,
      g = a.createGain(),
      o = a.createOscillator();
    const [start, end, duration] = cues[kind];
    o.type = kind === "set" ? "triangle" : "sine";
    o.frequency.setValueAtTime(start, t);
    o.frequency.exponentialRampToValueAtTime(end, t + duration);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(kind === "tap" ? 0.14 : 0.28, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, t + duration);
    o.connect(g);
    g.connect(a.destination);
    o.start(t);
    o.stop(t + duration);
  } catch {
    audioHelp();
  }
}
function switchSfx() {
  profile.sound = !profile.sound;
  if (profile.sound) fx("nav");
  else {
    $("audioHelp")?.remove();
    effects?.suspend().catch(() => {});
  }
  save();
  render();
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
