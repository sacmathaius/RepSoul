"use strict";
const el = (id) => document.getElementById(id);
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const art = new Image(),
  roster = new Image();
const screen = el("scene").getContext("2d");
let phase = "start",
  slide = 0,
  index = 0,
  typing = false,
  letterTimer,
  titleTimer,
  chosen = 0;
const pages = [
  [
    "The lantern keeper",
    "Welcome back, fallen soul. The fire still remembers you.",
  ],
  ["You", "The last thing I remember is the gate. I was holding it shut."],
  [
    "The lantern keeper",
    "You held it long enough for every last villager to get through.",
  ],
  ["You", "Then why is my name on that stone?"],
  [
    "The lantern keeper",
    "We searched the shore until the squall buried every track. That was three winters ago.",
  ],
  [
    "The lantern keeper",
    "The gate opens again on the longest day of June. Will you walk with me?",
  ],
  [
    "The lantern keeper",
    "Easy, my friend. Sit by the fire. I kept your place.",
  ],
  ["The lantern keeper", "Leave the broken sword. Take my hand."],
  [
    "The lantern keeper",
    "We have until summer. Tell me, what do you wish to build?",
  ],
];
const roles = [
  [
    "Warrior",
    "Muscle growth",
    "Build muscle through steady, repeatable training.",
    "First trial · The Forge",
    "Choose one familiar lift. Log a comfortable set and save the weight and reps.",
  ],
  [
    "Ninja",
    "Fat loss",
    "Combine strength training with regular movement.",
    "First trial · Silent Steps",
    "Take a short walk at your own pace and record your time.",
  ],
  [
    "Knight",
    "Strength",
    "Build confidence with the big lifts, one session at a time.",
    "First trial · Iron Gate",
    "Choose a familiar compound lift. Record a light practice set with controlled reps.",
  ],
  [
    "Viking",
    "Powerbuilding",
    "Pair strength work with muscle-building accessories.",
    "First trial · Two Axes",
    "Pick one main lift and one accessory. Record a comfortable set of each.",
  ],
  [
    "Samurai",
    "Athleticism",
    "Practise balance, coordination and controlled movement.",
    "First trial · Still Water",
    "Try a short balance drill next to a stable support. Record your time on each side.",
  ],
  [
    "Robot",
    "Endurance",
    "Build stamina with steady, sustainable effort.",
    "First trial · Power Core",
    "Choose an easy walk or ride. Record how long you can comfortably hold a conversation.",
  ],
];
function logo() {
  const ctx = el("logo").getContext("2d");
  ctx.drawImage(art, 55, 5, 790, 401, 0, 0, 790, 401);
  // Key the midnight sky out of the crest and remove stray stars.
  const data = ctx.getImageData(0, 0, 790, 401),
    d = data.data;
  for (let y = 0; y < 401; y++)
    for (let x = 0; x < 790; x++) {
      const k = (y * 790 + x) * 4;
      if (
        (y < 221 && (x < 222 || x > 565)) ||
        (y < 80 && (x < 330 || x > 451)) ||
        (d[k] < 48 && d[k + 1] < 60 && d[k + 2] < 110) ||
        (x > 737 && y < 305)
      )
        d[k + 3] = 0;
    }
  ctx.putImageData(data, 0, 0);
  // The next artwork starts two rows inside the center of the title frame.
  // Keep both outer tips of the gold outline intact.
  ctx.clearRect(190, 399, 410, 2);
}
art.onload = logo;
art.onerror = () => {
  el("logo").replaceWith(document.createTextNode("REPSOUL"));
};
art.src = "winter.png";
roster.src = "players.png";
const snow = Array.from({ length: 77 }, () => [
  Math.random() * 898,
  Math.random() * 814,
  2 + Math.random() * 5,
]);
let last = -1000;
function landscape(ms) {
  if (phase !== "story") return;
  if (!still) requestAnimationFrame(landscape);
  if (ms - last < 40) return;
  last = ms;
  if (!art.naturalWidth) {
    if (still)
      art.addEventListener("load", () => landscape(performance.now() + 50), {
        once: true,
      });
    return;
  }
  screen.drawImage(art, 0, 491, 898, 814, 0, 0, 898, 814);
  const s = still ? 0 : ms / 1000;
  screen.globalCompositeOperation = "lighter";
  for (const [x, y, r] of [
    [440, 610, 152],
    [510, 515, 65],
  ]) {
    const light = screen.createRadialGradient(x, y, 2, x, y, r);
    light.addColorStop(
      0,
      "rgba(255,135,36," +
        (0.19 + 0.06 * Math.sin(s * 9) + 0.04 * Math.sin(s * 16)) +
        ")",
    );
    light.addColorStop(1, "rgba(255,80,0,0)");
    screen.fillStyle = light;
    screen.fillRect(x - r, y - r, r * 2, r * 2);
  }
  screen.globalCompositeOperation = "source-over";
  for (let j = 0; j < 11; j++) {
    let t = (j * 0.317 + s * 0.56) % 1;
    screen.fillStyle = "rgba(255,188,60," + (1 - t) + ")";
    screen.fillRect(433 + Math.sin(t * 5 + j) * 30, 610 - t * 140, 5, 6);
  }
  for (let [x, y, z] of snow) {
    screen.fillStyle = "rgba(255,255,255," + z / 10 + ")";
    screen.fillRect(
      Math.floor((x + 15 * s + 9 * Math.sin(s + y) + 898) % 898),
      Math.floor((y + z * 11 * s) % 814),
      z,
      z,
    );
  }
}
// First Light plays once per opening. Unlock audio inside the user's tap.
const musicButton = el("theme");
let musicOn = true, themeContext, themeSource, themeGain, themeBuffer, themeLoad;
let generation = 0, offset = 0, started = 0, finished = false, failed = false;
try { musicOn = localStorage.getItem("rs-opening-music") !== "off"; } catch {}
function loadTheme() {
  return themeLoad ??= fetch("first-light.mp3?v=gl05")
    .then(response => {
      if (!response.ok) throw Error("Opening audio unavailable");
      return response.arrayBuffer();
    }).catch(error => { themeLoad = null; throw error; });
}
function musicLabel() {
  musicButton.textContent = failed ? "Retry music" : musicOn ? "Music on" : "Music off";
  musicButton.setAttribute("aria-pressed",String(musicOn && !failed));
}
function stopTheme(reset = false) {
  generation++;
  if (themeSource) {
    const t = themeContext.currentTime;
    offset += Math.max(0,t-started);
    themeGain.gain.setTargetAtTime(0,t,.04);
    themeSource.onended = null;
    themeSource.stop(t+.2);
    themeSource = null;
  }
  if (reset) { offset = 0; finished = false; failed = false; musicLabel(); }
}
async function startTheme() {
  if (!musicOn || finished || themeSource || document.hidden ||
      !["bell","chapter","story"].includes(phase)) return;
  const token = ++generation;
  try {
    const Context = window.AudioContext || window.webkitAudioContext;
    themeContext ??= new Context();
    const ctx = themeContext;
    if (ctx.state !== "running") await ctx.resume();
    if (token !== generation) return;
    if (!themeBuffer) {
      const bytes = await loadTheme();
      if (token !== generation) return;
      themeBuffer = await ctx.decodeAudioData(bytes.slice(0));
    }
    if (token !== generation || offset >= themeBuffer.duration) return;
    themeSource = ctx.createBufferSource();
    themeSource.buffer = themeBuffer;
    themeGain = ctx.createGain();
    themeSource.connect(themeGain);
    themeGain.connect(ctx.destination);
    themeSource.onended = () => { finished = true; themeSource = null; };
    started = ctx.currentTime;
    themeSource.start(started,offset);
  } catch {
    if (generation !== token) return;
    themeSource = null;
    themeLoad = null;
    failed = true;
    musicLabel();
  }
}
musicButton.onclick = () => {
  musicOn = failed || !musicOn;
  failed = false;
  musicLabel();
  try { localStorage.setItem("rs-opening-music",musicOn?"on":"off"); } catch {}
  if (musicOn) startTheme(); else stopTheme();
};
musicLabel();
if (musicOn) loadTheme().catch(()=>{});
document.addEventListener("visibilitychange",()=>document.hidden ? stopTheme() : startTheme());
window.addEventListener("pagehide",()=>stopTheme());

function go(next) {
  if (next === "start" || next === "picker") stopTheme(true);
  musicButton.hidden = next === "picker" || next === "ending";
  if (next === "story") el("skip").before(musicButton);
  else el("start").before(musicButton);
  el("start").classList.remove("tolling");
  el("chapter").style.animation = "";
  phase = next;
  clearTimeout(titleTimer);
  clearInterval(letterTimer);
  typing = false;
  for (let id of ["start", "chapter", "story", "picker", "ending"])
    el(id).hidden = id !== next;
  el("game").hidden = next === "start" || next === "chapter";
  el("skip").hidden = next !== "story";
  el("place").textContent =
    next === "story"
      ? "GEORGIAN BAY  /  JAN"
      : next === "picker"
        ? "REPSOUL"
        : "TRIAL PREVIEW";
  window.scrollTo(0, 0);
}
let shown = 0;
function begin() {
  if (phase === "bell") return chapterTitle();
  if (phase !== "start") return;
  phase = "bell";
  startTheme();
  if (still || !musicOn) return chapterTitle();
  el("start").classList.add("tolling");
  titleTimer = setTimeout(chapterTitle, 2950);
}
function chapterTitle() {
  if (phase !== "bell") return;
  shown = performance.now();
  go("chapter");
  titleTimer = setTimeout(openStory, still ? 2100 : 5000);
}
function openStory() {
  if (phase !== "chapter") return;
  if (!still && performance.now() - shown < 1400) {
    el("chapter").style.animation = "none";
    shown = -2000;
    return;
  }
  go("story");
  last = -1000;
  landscape(performance.now());
  say(0);
}
function button(label, fn, alt = false) {
  const btn = document.createElement("button");
  btn.className = "action" + (alt ? " alt" : "");
  btn.textContent = label;
  btn.onclick = fn;
  el("actions").append(btn);
}
function say(n) {
  slide = n;
  clearInterval(letterTimer);
  let [name, line] = pages[n];
  el("speaker").textContent = name;
  el("speech").setAttribute("aria-label", name + ". " + line);
  el("actions").replaceChildren();
  el("words").textContent = "";
  index = 0;
  typing = true;
  el("cursor").hidden = true;
  el("speech").disabled = false;
  if (still) {
    finish();
    return;
  }
  letterTimer = setInterval(() => {
    el("words").textContent = line.slice(0, ++index);
    if (index >= line.length) finish();
  }, 33);
}
function finish() {
  clearInterval(letterTimer);
  typing = false;
  el("words").textContent = pages[slide][1];
  el("actions").replaceChildren();
  el("cursor").hidden = slide === 5;
  if (slide === 5) {
    button("Rise again", () => say(7));
    button("I need a moment", () => say(6), true);
  } else if (slide === 8) button("Choose your path", pick);
  else if (slide === 6) button("I’m ready", () => say(7));
  else el("cursor").hidden = false;
}
function advance() {
  if (phase !== "story") return;
  if (typing) finish();
  else if (slide === 8) pick();
  else if (slide !== 5) say(slide + 1);
}
function portrait(i) {
  const c = document.createElement("canvas");
  c.width = 152;
  c.height = 166;
  c.className = "portrait";
  c.setAttribute("aria-hidden", "true");
  function paint() {
    const g = c.getContext("2d");
    const x = [64, 244, 419, 64, 244, 419][i],
      y = i < 3 ? 344 : 592;
    // Isolate each sprite inside its original grid cell.
    g.drawImage(roster, x, y, 152, 166, 0, 0, 152, 166);
    const im = g.getImageData(0, 0, 152, 166),
      v = im.data;
    for (let j = 0; j < v.length; j += 4) {
      const u = (j / 4) % 152,
        h = Math.floor(j / 608);
      if (
        (v[j] < 26 && v[j + 1] < 26 && v[j + 2] < 33) ||
        (i === 0 && ((h < 32 && u > 105) || u < 8 || h > 163))
      )
        v[j + 3] = 0;
    }
    g.putImageData(im, 0, 0);
  }
  if (roster.naturalWidth) paint();
  else roster.addEventListener("load", paint, { once: true });
  return c;
}
function select(i) {
  chosen = i;
  Array.from(el("heroes").children).forEach((b, k) =>
    b.setAttribute("aria-pressed", String(k === i)),
  );
  el("goal").textContent = roles[i][1];
  el("desc").textContent = roles[i][2];
  el("choose").textContent = "Choose " + roles[i][0] + "  ▸";
}
function pick() {
  go("picker");
  if (!el("heroes").children.length)
    roles.forEach(([name], i) => {
      const b = document.createElement("button");
      b.append(portrait(i), name);
      b.onclick = () => select(i);
      el("heroes").append(b);
    });
  select(chosen);
}
function complete() {
  const [name, goal, desc, title, quest] = roles[chosen];
  go("ending");
  el("heroTitle").textContent = name + " · Lv 1";
  el("resultTitle").textContent = title;
  el("result").textContent = quest;
  el("champion").replaceChildren(portrait(chosen));
}
el("start").onclick = begin;
el("chapter").onclick = openStory;
el("speech").onclick = advance;
el("scene").onclick = advance;
el("skip").onclick = pick;
el("choose").onclick = complete;
el("replay").onclick = () => {
  chosen = 0;
  go("start");
};
el("another").onclick = pick;
document.addEventListener("keydown", (e) => {
  if (
    e.repeat ||
    e.target.tagName === "BUTTON" ||
    !["Enter", " "].includes(e.key)
  )
    return;
  e.preventDefault();
  if (phase === "start" || phase === "bell") begin();
  else if (phase === "chapter") openStory();
  else if (phase === "story") advance();
});
el("realm").onclick = () => {
  const q = new URLSearchParams(location.search);
  q.set("hero", chosen);
  location.replace("./?" + q);
};
