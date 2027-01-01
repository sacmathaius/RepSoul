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
// Decode the local recording once. Keep the clip independent of button tones.
let campClip,
  campSource,
  campGain,
  loadingClip,
  fireOffset = 0,
  fireStart = 0;
function toggleAmbience() {
  profile.ambience = !profile.ambience;
  save();
  render();
}
function wantsFire() {
  return !!profile.ambience && !document.hidden && !modal.open && !!$("woods");
}
function stopFire() {
  if (!campSource) return;
  const t = effects.currentTime;
  fireOffset = (fireOffset + Math.max(0, t - fireStart)) % campClip.duration;
  campGain.gain.cancelScheduledValues(t);
  campGain.gain.setTargetAtTime(0, t, 0.035);
  campSource.stop(t + 0.16);
  campSource = null;
}
async function syncAmbience() {
  if (!wantsFire()) return stopFire();
  if (campSource && effects?.state === "running") return;
  try {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!effects || effects.state === "closed") effects = new Context();
    const a = effects;
    if (a.state !== "running") await a.resume();
    if (!wantsFire() || campSource || a.state !== "running") return;
    if (!campClip) {
      loadingClip ??= fetch("winter-camp.mp3?v=gl04")
        .then((response) => {
          if (!response.ok) throw Error("Recording unavailable");
          return response.arrayBuffer();
        })
        .then((data) => a.decodeAudioData(data));
      campClip = await loadingClip;
    }
    if (!wantsFire() || campSource) return;
    const source = a.createBufferSource(),
      gain = a.createGain();
    source.buffer = campClip;
    source.loop = true;
    source.connect(gain);
    gain.connect(a.destination);
    fireStart = a.currentTime;
    gain.gain.setValueAtTime(0, fireStart);
    gain.gain.linearRampToValueAtTime(0.85, fireStart + 0.35);
    source.start(fireStart, fireOffset);
    campGain = gain;
    campSource = source;
  } catch {
    loadingClip = null;
    if (!wantsFire()) return;
    profile.ambience = false;
    save();
    render();
    alert(
      "Couldn’t play the campfire. Check your connection and tap the ambience button to retry.",
    );
  }
}
new MutationObserver(syncAmbience).observe(modal, {
  attributes: true,
  attributeFilter: ["open"],
});
document.addEventListener("visibilitychange", syncAmbience);
window.addEventListener("pagehide", stopFire);
window.addEventListener("pageshow", syncAmbience);
document.addEventListener(
  "click",
  (e) => {
    if (
      !e.target.closest(".audio") &&
      wantsFire() &&
      effects?.state !== "running"
    )
      syncAmbience();
  },
  true,
);
