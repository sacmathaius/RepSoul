const meta = (name) =>
  EXERCISES.find((e) => e[0].toLowerCase() === name.toLowerCase()) || [
    name,
    "Custom",
    "",
  ];
const types = ["Working", "Warm-up", "Drop", "AMRAP", "Timed"];
const blank = () => ({
  weight: "",
  reps: "",
  type: "Working",
  rir: "",
  rpe: "",
  done: false,
});
const rows = (w) =>
  w.rows ||
  Array.from({ length: w.sets }, () => ({
    ...blank(),
    reps: w.reps,
    weight: w.kg ?? "",
    done: true,
  }));
const kg = (w, r) =>
  ((Number(w.base) || 0) + (Number(r.weight) || 0) * (w.side ? 2 : 1)) *
  (w.unit === "lb" ? 0.45359237 : 1);
const bestLoad = (w) =>
  Math.max(
    0,
    ...rows(w)
      .filter((r) => r.type !== "Warm-up" && r.type !== "Timed" && r.done)
      .map((r) => kg(w, r)),
  );
const summary = (w) =>
  rows(w)
    .map(
      (r) =>
        (r.weight !== ""
          ? r.weight + " " + (w.unit || "kg") + (w.side ? "/side" : "") + " × "
          : "") +
        r.reps +
        (r.type === "Timed" ? " sec" : ""),
    )
    .join(" · ");
const sessions = () => [
  ...new Set(
    log
      .slice()
      .sort((a, b) => b.date.localeCompare(a.date))
      .map((w) => w.session || w.id),
  ),
];
const ofSession = (id) => log.filter((w) => (w.session || w.id) === id);
function planName() {
  const list = splits[profile.split] || ["Freestyle"];
  return list[sessions().length % list.length];
}
function plan() {
  const groups = {
    Push: ["chest", "shoulders", "triceps"],
    Pull: ["lats", "middle back", "biceps"],
    Legs: ["quadriceps", "hamstrings", "calves"],
    Upper: ["chest", "middle back", "shoulders", "biceps"],
    Lower: ["quadriceps", "glutes", "hamstrings"],
    Chest: ["chest"],
    Back: ["middle back", "lats"],
    Shoulders: ["shoulders", "traps"],
    Arms: ["biceps", "triceps"],
    "Chest & back": ["chest", "lats", "middle back"],
    "Shoulders & arms": ["shoulders", "biceps", "triceps"],
    "Full body": ["quadriceps", "chest", "lats", "hamstrings"],
  };
  const words = (profile.avoid || "")
    .toLowerCase()
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const pool = EXERCISES.filter(
    ([n, m, k]) =>
      (!profile.kit?.length || profile.kit.includes(k)) &&
      !words.some((t) => n.toLowerCase().includes(t)) &&
      !/stretch|release|smr/i.test(n) &&
      (profile.skill !== "Beginner" || guides.get(n)?.[0] === "beginner"),
  );
  const match =
    [
      /curl|press|raise|row/i,
      /step|walk|squat/i,
      /squat|deadlift|press/i,
      /barbell|press|curl/i,
      /jump|step|lunge/i,
      /walk|bike|run/i,
    ][arcs.indexOf(profile.arc)] || /press|squat|row/i;
  return (groups[planName()] || [])
    .map((g) => {
      const a = pool.filter((x) => x[1] === g);
      return (a.find((x) => match.test(x[0])) || a[0])?.[0];
    })
    .filter(Boolean);
}
function exercise(name) {
  const last = log
    .filter((w) => w.name.toLowerCase() === name.toLowerCase())
    .sort((a, b) => b.date.localeCompare(a.date))[0];
  return {
    id: uid(),
    name,
    base: last?.base || "",
    side: last?.side || false,
    unit: last?.unit || profile.unit || "kg",
    group: "",
    rows: [blank()],
  };
}
function logForm() {
  focusIndex = -1;
  if (tutorial) leaveStory();
  if (!draft)
    draft = {
      id: uid(),
      date: nowDay(),
      items: [],
      rest: profile.seconds ?? 90,
    };
  save();
  render();
  editor();
}
let replacing = -1,
  focusIndex = -1;
function editor(keep = false) {
  replacing = -1;
  const y = modal.scrollTop;
  if (!draft) return;
  const list = plan(),
    focused = focusIndex >= 0 && !!draft.items[focusIndex];
  popup(
    draft.edit ? "Editing workout" : esc(planName()),
    focused ? "Focus mode" : "Training ground",
    '<div class="clock row"><button onclick="adjust(-15)">−15</button><b id="clock"></b><button onclick="adjust(15)">+15</button><button onclick="stopRest()">Skip</button></div>' +
      (focused
        ? ""
        : '<div class="pair">' +
          field(
            "date",
            "Training day",
            'type="date" max="' +
              nowDay() +
              '" value="' +
              esc(draft.date) +
              '" onchange="draft.date=this.value;save()"',
          ) +
          field(
            "duration",
            "Rest seconds",
            'type="number" min="0" max="900" value="' +
              esc(draft.rest) +
              '" onchange="draft.rest=Math.max(0,Math.min(900,+this.value));save()"',
          ) +
          "</div>") +
      (!draft.items.length
        ? (list.length
            ? btn(
                "Load " + esc(planName()) + " · " + list.length + " exercises",
                "usePlan()",
                true,
              )
            : "") +
          routines
            .map((r, i) => btn(esc(r.name), "usePlan(" + i + ")", true))
            .join("")
        : "") +
      draft.items
        .map((w, i) => (focused && i !== focusIndex ? "" : exerciseUI(w, i)))
        .join("") +
      (focused
        ? btn("Show all exercises", "focusIndex=-1;editor()", true)
        : '<form id="add">' +
          field(
            "w-name",
            "Add or type your own exercise",
            'maxlength="60" required autocomplete="off" oninput="suggest()" placeholder="Search exercises"',
          ) +
          '<div id="w-list"></div><p id="w-info"></p><button class="minor">+ Add exercise</button></form>' +
          (friendEnabled()
            ? '<label class="toggle"><input type="checkbox" ' +
              (draft.friendShare ? "checked" : "") +
              ' onchange="draft.friendShare=this.checked;save()">Share summaries with friends</label>'
            : "") +
          (guildId && modern
            ? '<label class="toggle"><input type="checkbox" id="public" ' +
              (draft.shared ? "checked" : "") +
              ' onchange="draft.shared=this.checked;save()">Share exercise summaries with current guild</label>'
            : "") +
          btn("Finish workout", "finishWorkout()") +
          btn("Training guide", "trainingGuide()", true) +
          btn("Save as routine", "routine()", true) +
          btn("Discard changes", "discard()", true)),
  );
  modal.className = "training";
  if ($("add"))
    $("add").onsubmit = (e) => {
      e.preventDefault();
      addMove();
    };
  if (keep) modal.scrollTop = y;
  tick();
}
function addMove() {
  const name = $("w-name").value.trim();
  if (!name) return;
  if (replacing >= 0) draft.items[replacing] = exercise(name);
  else draft.items.push(exercise(name));
  replacing = -1;
  save();
  editor();
  modal
    .querySelectorAll("article")
    .item(draft.items.length - 1)
    ?.scrollIntoView({ block: "nearest" });
}
function usePlan(i) {
  draft.items =
    i === undefined
      ? plan().map(exercise)
      : routines[i].items.map((w) => ({ ...structuredClone(w), id: uid() }));
  save();
  editor();
}
function routine() {
  if (!draft.items.length) return alert("Add an exercise first.");
  const name = prompt("Routine name")?.trim();
  if (name) {
    routines.push({
      id: uid(),
      name,
      items: draft.items.map((w) => ({
        ...w,
        rows: w.rows.map((r) => ({ ...r, done: false })),
      })),
    });
    save();
    alert("Routine saved");
  }
}
function exerciseUI(w, i) {
  const past = log
    .filter(
      (x) =>
        x.name.toLowerCase() === w.name.toLowerCase() &&
        (x.session || x.id) !== draft.id &&
        x.date <= draft.date,
    )
    .sort((a, b) => b.date.localeCompare(a.date))[0];
  const m = meta(w.name),
    guide = guides.get(m[0]);
  const prop = (k, value) =>
    "draft.items[" + i + "]." + k + "=" + value + ";save()";
  return (
    '<article><div class="row"><h2>' +
    esc(w.name) +
    '</h2><button onclick="focusIndex=' +
    (focusIndex === i ? -1 : i) +
    ';editor()">Focus</button></div>' +
    tag(esc(m.slice(1).join(" · "))) +
    (past ? "<p>Last · " + esc(summary(past)) + "</p>" : "") +
    '<div class="row"><button class="unit" onclick="toggleUnit(' +
    i +
    ')">' +
    esc(w.unit || "kg") +
    ' ⇄</button><label><input type="checkbox" ' +
    (w.side ? "checked" : "") +
    ' onchange="' +
    prop("side", "this.checked") +
    ';editor(true)">Per side</label><label>Base <input class="base" type="number" inputmode="decimal" min="0" value="' +
    esc(w.base || "") +
    '" oninput="' +
    prop("base", "this.value") +
    ";totals(" +
    i +
    ')"></label></div>' +
    w.rows.map((r, j) => setUI(w, i, r, j)).join("") +
    btn(
      "+ Set",
      "draft.items[" + i + "].rows.push(blank());save();editor(true)",
      true,
    ) +
    "<details><summary>Guide · superset · edit</summary><p>Warm-up prepares a lift. Drop uses a lighter load after a set. AMRAP means as many reps as possible with good form. RIR counts reps in reserve. RPE rates effort from 1 to 10. Give exercises the same group to alternate them.</p>" +
    field(
      "group" + i,
      "Superset group",
      'maxlength="12" value="' +
        esc(w.group || "") +
        '" oninput="' +
        prop("group", "this.value") +
        '"',
    ) +
    (guide
      ? "<ol>" +
        guide[1].map((x) => "<li>" + esc(x) + "</li>").join("") +
        "</ol>"
      : "") +
    btn("Replace exercise", "replaceMove(" + i + ")", true) +
    btn("Remove exercise", "removeMove(" + i + ")", true) +
    "</details></article>"
  );
}
function replaceMove(i) {
  if (confirm("Replace exercise and its draft sets?")) {
    focusIndex = -1;
    editor();
    replacing = i;
    $("w-name").focus();
    $("w-name").placeholder = "Select replacement";
    $("w-name").closest("form").querySelector("button").textContent = "Replace";
  }
}
function removeMove(i) {
  if (confirm("Remove this exercise?")) {
    draft.items.splice(i, 1);
    focusIndex = replacing = -1;
    save();
    editor();
  }
}
function toggleUnit(i) {
  const w = draft.items[i],
    f = w.unit === "lb" ? 0.45359237 : 1 / 0.45359237;
  for (const r of w.rows)
    if (r.weight !== "") r.weight = +(r.weight * f).toFixed(3);
  if (w.base) w.base = +(w.base * f).toFixed(3);
  w.unit = w.unit === "lb" ? "kg" : "lb";
  save();
  editor(true);
}
function setUI(w, i, r, j) {
  const path = "draft.items[" + i + "].rows[" + j + "]";
  const inp = (k, label) =>
    '<input type="number" inputmode="' +
    (k === "reps" ? "numeric" : "decimal") +
    '" aria-label="' +
    label +
    " " +
    (j + 1) +
    '" placeholder="' +
    label +
    '" value="' +
    esc(r[k] ?? "") +
    '" oninput="' +
    path +
    "." +
    k +
    "=this.value;save();totals(" +
    i +
    ')">';
  return (
    '<section class="' +
    (r.done ? "completed" : "") +
    '"><div class="set"><b>' +
    (j + 1) +
    "</b>" +
    inp("weight", w.unit || "kg") +
    inp("reps", r.type === "Timed" ? "sec" : "reps") +
    '<button aria-label="Complete set" aria-pressed="' +
    !!r.done +
    '" onclick="mark(' +
    i +
    "," +
    j +
    ')">✓</button><button aria-label="Remove set" onclick="removeSet(' +
    i +
    "," +
    j +
    ')">×</button></div><div class="row"><select aria-label="Set type" onchange="' +
    path +
    '.type=this.value;save();editor(true)">' +
    types
      .map(
        (t) =>
          "<option " + (r.type === t ? "selected" : "") + ">" + t + "</option>",
      )
      .join("") +
    '</select><small id="total' +
    i +
    "-" +
    j +
    '">' +
    total(w, r) +
    "</small><details><summary>Effort</summary>" +
    inp("rir", "RIR") +
    inp("rpe", "RPE") +
    "</details></div></section>"
  );
}
function total(w, r) {
  return w.side || w.base
    ? (kg(w, r) / (w.unit === "lb" ? 0.45359237 : 1)).toFixed(1) +
        " " +
        esc(w.unit)
    : "";
}
function totals(i) {
  const w = draft.items[i];
  w.rows.forEach(
    (r, j) => ($("total" + i + "-" + j).textContent = total(w, r)),
  );
}
function removeSet(i, j) {
  const w = draft.items[i];
  if (w.rows[j].done && !confirm("Remove completed set?")) return;
  w.rows.splice(j, 1);
  save();
  editor(true);
}
function valid(w, r) {
  return (
    +r.reps >= 1 &&
    Number.isInteger(+r.reps) &&
    +r.reps <= (r.type === "Timed" ? 86400 : 999) &&
    +r.weight >= 0 &&
    +(w.base || 0) >= 0 &&
    kg(w, r) <= 999 &&
    (r.rir === "" || (+r.rir >= 0 && +r.rir <= 100)) &&
    (r.rpe === "" || (+r.rpe >= 1 && +r.rpe <= 10))
  );
}
function mark(i, j) {
  const w = draft.items[i],
    r = w.rows[j];
  if (!r.done && !valid(w, r))
    return alert("Check reps, load, RIR and RPE (1–10).");
  r.done = !r.done;
  if (r.done) {
    const mate =
      w.group &&
      draft.items.findIndex(
        (x, k) => k !== i && x.group === w.group && x.rows.some((t) => !t.done),
      );
    if (typeof mate === "number" && mate >= 0 && focusIndex >= 0)
      focusIndex = mate;
    draft.until = Date.now() + draft.rest * 1000;
    beep();
  }
  save();
  editor(true);
  if (r.done) strike();
  if (r.done && !matchMedia("(prefers-reduced-motion:reduce)").matches)
    $("clock").animate(
      [{ transform: "scale(1.3)", color: "#fff" }, { transform: "scale(1)" }],
      350,
    );
}
function beep() {
  fx("set");
}
function adjust(n) {
  draft.until = Math.max(Date.now(), draft.until || 0) + n * 1000;
  save();
  tick();
}
function stopRest() {
  draft.until = 0;
  save();
  tick();
}
function tick() {
  if (!draft || !$("clock")) return;
  const n = Math.ceil(((draft.until || 0) - Date.now()) / 1000);
  if (draft.until && n <= 0) {
    draft.until = 0;
    beep();
    save();
  }
  $("clock").textContent = n > 0 ? n + "s" : "Ready";
}
setInterval(tick, 500);
function discard() {
  if (confirm("Discard this draft? Saved sessions stay intact.")) {
    draft = null;
    focusIndex = replacing = -1;
    save();
    visit(0);
  }
}
function finishWorkout() {
  if (!draft.date || draft.date > nowDay())
    return alert("Check the training date.");
  const complete = draft.items
    .map((w) => ({ ...w, rows: w.rows.filter((r) => r.done) }))
    .filter((w) => w.rows.length);
  if (!complete.length) return alert("Tap ✓ on at least one set.");
  if (
    complete.some((w) => w.rows.length > 99 || w.rows.some((r) => !valid(w, r)))
  )
    return alert("Check completed sets and loads.");
  if (
    draft.items.some((w) => w.rows.some((r) => !r.done)) &&
    !confirm("Only checked sets will be saved. Continue?")
  )
    return;
  if (draft.shared && !guildId)
    return alert("Connect your guild first or uncheck sharing.");
  const next = complete.map((w) => ({
    ...w,
    session: draft.id,
    date: draft.date,
    sets: w.rows.length,
    reps: w.rows[0].reps,
    kg: bestLoad(w) || null,
    shared: draft.shared ? guildId : null,
    friendOwner: draft.friendShare && friendEnabled() ? myId() : null,
  }));
  const old = ofSession(draft.id),
    remaining = log.filter((w) => !old.includes(w));
  const best = next.filter((w) => {
    const before = remaining.filter(
      (x) => x.name === w.name && x.date <= w.date,
    );
    return before.length && bestLoad(w) > Math.max(...before.map(bestLoad));
  });
  const comeback =
    !draft.edit &&
    remaining.length &&
    remaining.every((w) => w.date <= shift(draft.date, -8));
  const before = log,
    backup = draft,
    firstDay = !log.some((w) => w.date === draft.date);
  log = remaining.concat(next);
  draft = null;
  focusIndex = replacing = -1;
  save();
  if (!saved) {
    log = before;
    draft = backup;
    return alert("Storage full. Draft kept open. Export a backup.");
  }
  visit(0);
  sync(old.map((w) => w.id));
  popup(
    "Battle complete",
    comeback ? "Welcome back" : "Flame rekindled",
    tag(
      next.length +
        " exercises · " +
        next.reduce((n, w) => n + w.sets, 0) +
        " sets",
    ) +
      ("<p>" +
        (firstDay
          ? "+100 XP · +100 Souls"
          : "Training saved · daily reward already earned") +
        "</p>") +
      best.map((w) => "<h2>New record · " + esc(w.name) + "</h2>").join("") +
      btn("Return to camp", "visit(0)") +
      btn("Weekly report", "showLog()", true),
  );
}
function editSession(i) {
  if (draft)
    return alert("Finish or discard your current workout before editing.");
  const id = sessions()[i],
    a = ofSession(id);
  draft = {
    id,
    date: a[0].date,
    rest: profile.seconds ?? 90,
    shared: !!guildId && a[0].shared === guildId,
    friendShare: friendEnabled() && a[0].friendOwner === myId(),
    edit: true,
    items: a.map((w) => structuredClone({ unit: "kg", ...w, rows: rows(w) })),
  };
  logForm();
}
function deleteSession(i) {
  if (!confirm("Delete this session?")) return;
  const old = ofSession(sessions()[i]);
  log = log.filter((w) => !old.includes(w));
  save();
  render();
  sync(old.map((w) => w.id));
  showLog();
}
function region(w) {
  const m = meta(w.name)[1];
  if (m === "chest")
    return /incline/i.test(w.name)
      ? "Upper chest"
      : /decline/i.test(w.name)
        ? "Lower chest"
        : m;
  if (m === "shoulders")
    return /rear|reverse/i.test(w.name)
      ? "Rear delts"
      : /lateral/i.test(w.name)
        ? "Side delts"
        : m;
  return m;
}
function showLog() {
  const tally = new Map();
  for (const w of log.filter((w) => w.date >= monday() && w.date <= nowDay()))
    tally.set(
      region(w),
      (tally.get(region(w)) || 0) +
        rows(w).filter((r) => r.type !== "Warm-up").length,
    );
  popup(
    "This week · working sets",
    "Training journal",
    Array.from(
      tally,
      ([m, n]) => '<div class="row"><span>' + esc(m) + "</span>" + n + "</div>",
    ).join("") +
      "<p>Primary muscle estimates only. No sets logged for " +
      ["chest", "lats", "quadriceps", "hamstrings", "shoulders"]
        .filter(
          (m) => !log.some((w) => w.date >= monday() && meta(w.name)[1] === m),
        )
        .join(", ") +
      ".</p>" +
      btn("Train", "logForm()") +
      sessions()
        .map(
          (id, i) =>
            "<article>" +
            tag(esc(ofSession(id)[0].date)) +
            ofSession(id)
              .map(
                (w) =>
                  "<p>" +
                  esc(w.name) +
                  "<small>" +
                  esc(summary(w)) +
                  "</small></p>",
              )
              .join("") +
            '<div class="pair">' +
            btn("Edit", "editSession(" + i + ")", true) +
            btn("Delete", "deleteSession(" + i + ")", true) +
            "</div></article>",
        )
        .join(""),
  );
}
function strike() {
  if (matchMedia("(prefers-reduced-motion:reduce)").matches) return;
  const strike = document.createElement("div");
  strike.className = "strike";
  strike.innerHTML =
    '<canvas class="face" width="152" height="164" data-i="' +
    hero +
    '"></canvas><span>✦</span><strong>Set complete</strong>';
  modal.querySelector(".clock").append(strike);
  portraits();
  setTimeout(() => strike.remove(), 850);
}
function trainingGuide() {
  popup(
    "Field notes",
    "Training guide",
    "<p>" +
      esc(profile.arc || arcs[hero]) +
      " · " +
      esc(profile.skill || "Beginner") +
      "</p>" +
      Object.entries(splits)
        .map(
          ([s, list]) =>
            "<article>" +
            tag(esc(s)) +
            "<p>" +
            esc(
              {
                Custom:
                  "Save your own sequence as a routine. Load it at the start of any session.",
                Freestyle: "Choose exercises as you go.",
                "Full body": "Cover upper and lower body in one session.",
              }[s] || list.join(" → "),
            ) +
            "</p></article>",
        )
        .join("") +
      "<p>Plans rotate after a saved session. Choose a weight unit for each exercise. Per side doubles the plates and adds the machine base once. For a timed set, enter seconds in the reps field.</p>" +
      btn("Back to training", "editor()"),
  );
}
