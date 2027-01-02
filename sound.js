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
    if (!profile.ambience) effects?.suspend().catch(() => {});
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
// Keep only the active location decoded. Resume each soundscape where it left off.
const scenes = ["winter-camp.mp3?v=gl04", "Guild-Hall.mp3?v=gl06", "Boss-Chainmail.mp3?v=gl06"];
const offsets = [0, 0, 0];
let playing, loading, cached, away = false;
function toggleAmbience() {
  profile.ambience = !profile.ambience;
  save();
  render();
}
function wantedScene() {
  if (away || tutorial || !profile.ambience || document.hidden || modal.open) return -1;
  return page === 0 && !$("woods") ? -1 : page;
}
function stopScene() {
  if (!playing) return;
  const {source, gain, scene, start} = playing;
  playing = null;
  const t = source.context.currentTime;
  offsets[scene] = (offsets[scene] + Math.max(0, t - start)) % source.buffer.duration;
  gain.gain.cancelScheduledValues(t);
  gain.gain.setTargetAtTime(0, t, 0.035);
  source.stop(t + 0.16);
}
async function syncAmbience() {
  const scene = wantedScene();
  if (playing && playing.scene !== scene) stopScene();
  if (loading && loading.scene !== scene) {
    loading.controller.abort();
    loading = null;
  }
  if (scene < 0) return;
  let job;
  try {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!effects || effects.state === "closed") effects = new Context();
    const a = effects;
    if (a.state !== "running") await a.resume();
    if (scene !== wantedScene() || playing || loading || a.state !== "running") return;
    if (cached?.scene !== scene) {
      cached = null;
      job = loading = {scene, controller: new AbortController()};
      const res = await fetch(scenes[scene], {signal:job.controller.signal});
      if (!res.ok) throw Error("Recording unavailable");
      const clip = await a.decodeAudioData(await res.arrayBuffer());
      if (loading !== job) return;
      loading = null;
      cached = {scene, clip};
    }
    if (scene !== wantedScene() || playing) return;
    const source = a.createBufferSource(), gain = a.createGain(), start = a.currentTime;
    source.buffer = cached.clip;
    source.loop = true;
    source.connect(gain);
    gain.connect(a.destination);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(scene === 0 ? 0.85 : scene === 2 ? 0.42 + 0.24 * threat().ratio : 0.55, start + 0.35);
    source.start(start, offsets[scene]);
    playing = {source, gain, scene, start};
  } catch (error) {
    if (loading === job) loading = null;
    if (scene !== wantedScene() || error.name === "AbortError") return;
    console.warn("Ambience unavailable", error);
  }
}
new MutationObserver(syncAmbience).observe(modal, {
  attributes: true,
  attributeFilter: ["open"],
});
document.addEventListener("visibilitychange", syncAmbience);
window.addEventListener("pagehide", () => { away = true; syncAmbience(); });
window.addEventListener("pageshow", () => { away = false; syncAmbience(); });
document.addEventListener(
  "click",
  (e) => {
    if (
      !e.target.closest(".audio") &&
      wantedScene() >= 0 &&
      (!playing || effects?.state !== "running")
    )
      syncAmbience();
  },
  true,
);
