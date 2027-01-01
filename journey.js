const arcs = [
  "Muscle growth",
  "Fat loss",
  "Strength",
  "Powerbuilding",
  "Athleticism",
  "Endurance",
];
const splits = {
  "Full body": ["Full body"],
  "Push / Pull / Legs": ["Push", "Pull", "Legs"],
  "Upper / Lower": ["Upper", "Lower"],
  "PPL + Upper / Lower": ["Push", "Pull", "Legs", "Upper", "Lower"],
  "Bro split": ["Chest", "Back", "Legs", "Shoulders", "Arms"],
  Arnold: ["Chest & back", "Shoulders & arms", "Legs"],
  Custom: ["Custom"],
  Freestyle: ["Freestyle"],
};
const kit = [...new Set(EXERCISES.map((e) => e[2]).filter(Boolean))];
const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const lore = [
  "Lake-effect snow sweeps in from Huron. Follow the hound across the drifts.",
  "Chapter 1.2 · Tracks cross the frozen river. Follow the stag.",
  "The Warden bars the bridge. Rally the smiths.",
  "Thorns smother the orchard. Free the village.",
  "Smoke rises over Emberhold. Hold the line.",
  "The solstice gate opens. Face the king together.",
];
const select = (id, label, list, val) =>
  '<label class="field">' +
  label +
  '<select id="' +
  id +
  '">' +
  list
    .map(
      (v) =>
        "<option " +
        (String(v) === String(val) ? "selected" : "") +
        ">" +
        esc(v) +
        "</option>",
    )
    .join("") +
  "</select></label>";
const checks = (id, list, values) =>
  '<div class="checks">' +
  list
    .map(
      (v, i) =>
        '<label><input name="' +
        id +
        '" type="checkbox" value="' +
        i +
        '" ' +
        (values.includes(v) ? "checked" : "") +
        ">" +
        esc(v) +
        "</label>",
    )
    .join("") +
  "</div>";
const checked = (id, list) =>
  Array.from(
    document.querySelectorAll('input[name="' + id + '"]:checked'),
    (e) => list[e.value],
  );
const colors = ["Gold", "Mint", "Ice", "Rose"];
function setup() {
  const p = profile;
  popup(
    "Chapter I · Your path",
    "Welcome, friend",
    '<form id="setup">' +
      field(
        "alias",
        "Name",
        'required maxlength="24" pattern=".*\\S.*" value="' +
          esc(p.name || "") +
          '"',
      ) +
      select("class", "Character", classes, classes[hero]) +
      select("arc", "Training goal", arcs, p.arc || arcs[hero]) +
      select("color", "Accent", colors, p.color) +
      '<div class="pair">' +
      field(
        "cm",
        "Height · cm (optional)",
        'type="number" step="any" min="1" max="300" value="' +
          esc(p.cm || "") +
          '"',
      ) +
      field(
        "mass",
        "Weight · kg (optional)",
        'type="number" min="1" max="700" step="any" value="' +
          esc(p.mass || "") +
          '"',
      ) +
      "</div>" +
      select(
        "skill",
        "Experience",
        ["Beginner", "Intermediate", "Advanced"],
        p.skill,
      ) +
      select("plan", "Training split", Object.keys(splits), p.split) +
      '<div class="pair">' +
      select("freq", "Days per week", [1, 2, 3, 4, 5, 6, 7], goal) +
      select("units", "Default weight", ["kg", "lb"], p.unit) +
      "</div>" +
      select(
        "reset",
        "New day starts at (local hour)",
        Array.from({ length: 24 }, (_, i) => i),
        p.reset ?? 4,
      ) +
      '<fieldset id="schedule"><legend>Scheduled rest days · optional</legend><p id="restHint" role="status" tabindex="-1"></p>' +
      checks("rest", weekdays, p.rest || []) +
      '<button type="button" id="clearRest">Clear rest days</button></fieldset><p>Equipment · leave blank for all</p>' +
      checks("kit", kit, p.kit || []) +
      field(
        "avoid",
        "Skip in plans · words separated by commas",
        'value="' + esc(p.avoid || "") + '"',
      ) +
      field(
        "seconds",
        "Rest timer · seconds, 0 to disable",
        'type="number" required min="0" max="900" value="' +
          esc(p.seconds ?? 90) +
          '"',
      ) +
      '<label class="toggle"><input type="checkbox" id="sound" ' +
      (p.sound ? "checked" : "") +
      '>Sound effects</label><button class="primary">Enter the realm</button></form>',
  );
  const boxes = [...$("schedule").querySelectorAll("input")];
  function updateSchedule() {
    const limit = 7 - Number($("freq").value);
    const selected = boxes.filter((box) => box.checked).length;
    const extra = selected - limit;
    for (const box of boxes) box.disabled = !box.checked && extra >= 0;
    $("clearRest").hidden = !selected;
    $("restHint").classList.toggle("conflict", extra > 0);
    $("restHint").textContent =
      extra > 0
        ? "Uncheck " +
          extra +
          (extra === 1 ? " rest day" : " rest days") +
          " or lower your weekly training goal."
        : limit === 0
          ? "Training 7 days leaves no fixed rest days. Lower your weekly goal to reserve one."
          : selected +
            " of " +
            limit +
            " selected. " +
            (selected === limit
              ? "Uncheck a day to swap it."
              : "Leave blank for a flexible schedule.");
    return extra <= 0;
  }
  $("freq").onchange = updateSchedule;
  $("schedule").onchange = updateSchedule;
  $("clearRest").onclick = () => {
    boxes.forEach((box) => (box.checked = false));
    updateSchedule();
  };
  updateSchedule();
  $("setup").onsubmit = (e) => {
    e.preventDefault();
    const rest = checked("rest", weekdays);
    if (!updateSchedule()) {
      $("restHint").focus();
      $("schedule").scrollIntoView({ block: "center" });
      return;
    }
    hero = classes.indexOf($("class").value);
    goal = +$("freq").value;
    profile = {
      ...p,
      name: $("alias").value.trim(),
      arc: $("arc").value,
      color: $("color").value,
      cm: $("cm").value,
      mass: $("mass").value,
      skill: $("skill").value,
      split: $("plan").value,
      unit: $("units").value,
      reset: +$("reset").value,
      kit: checked("kit", kit),
      rest,
      seconds: +$("seconds").value,
      sound: $("sound").checked,
      avoid: $("avoid").value,
    };
    save();
    if (profile.sound) fx("nav");
    visit(0);
    if (friendInvite) companions();
    else if (invite) friends();
    else sync();
  };
}
function protectedDay(d) {
  return (
    !!breaks[d] ||
    (profile.rest || []).includes(weekdays[new Date(d + "T12:00").getDay()])
  );
}
function streak() {
  const days = new Set(log.map((w) => w.date)),
    g = new Set(received()),
    end = nowDay();
  let count = 0,
    best = 0,
    used = 0,
    month = "";
  for (let d = [...days].sort()[0]; d && d <= end; d = shift(d, 1)) {
    if (month !== d.slice(0, 7)) {
      month = d.slice(0, 7);
      used = 0;
    }
    if (days.has(d)) count++;
    else if (count && d !== end && !protectedDay(d) && !g.has(d)) {
      if (used < 2) used++;
      else count = 0;
    }
    best = Math.max(best, count);
  }
  return { count, best, used };
}
function recovery() {
  const s = streak();
  popup(
    "Campfire · best " + s.best,
    s.count + " training days",
    "<p>Rest, injury, holiday and gifts protect your streak. Two automatic freezes each month cover missed days. " +
      (2 - s.used) +
      " left. Your training day resets at " +
      (profile.reset || 0) +
      ":00.</p>" +
      field("from", "From", 'type="date" value="' + nowDay() + '"') +
      field("to", "Through", 'type="date" value="' + nowDay() + '"') +
      select(
        "why",
        "Time away",
        ["Rest", "Injury", "Holiday", "Clear"],
        breaks[nowDay()],
      ) +
      btn("Update recovery", "recordBreak()") +
      btn("Weekly schedule", "setup()", true) +
      "<p>" +
      [
        "The lantern remembers every return.",
        "Even the forge cools between strikes.",
        "A small flame can relight a hall.",
      ][Math.floor(Math.random() * 3)] +
      "</p>",
  );
}
function recordBreak() {
  const a = $("from").value,
    b = $("to").value;
  if (!a || !b || a > b || b > shift(a, 365))
    return alert("Choose a range up to one year.");
  for (let d = a; d <= b; d = shift(d, 1))
    if ($("why").value === "Clear") delete breaks[d];
    else breaks[d] = $("why").value;
  save();
  visit(0);
}
const trained = () => new Set(log.map((x) => x.date)).size;
function bonus() {
  return (
    awards.length * 200 +
    community.reduce(
      (n, c) =>
        n +
        (c.claimant === myId()
          ? c.route === "consume" && c.activated
            ? 50
            : c.route === "guard" && c.returned
              ? 25
              : 0
          : c.owner === myId() && c.returned
            ? 50
            : 0),
      0,
    )
  );
}
function progression() {
  document.documentElement.style.setProperty(
    "--gold",
    ["#ffd06a", "#80f7bf", "#98eaff", "#ffa2b2"][
      Math.max(0, colors.indexOf(profile.color))
    ],
  );
  let changed = false;
  for (const [key, p] of [
    ["forest", weekDays(log.map((w) => w.date)) / goal],
    ["port" + guildId, dealt() / maxHp()],
  ]) {
    [
      p >= 1,
      key === "forest" ? trained() >= 3 : p > 0,
      p >= 2 / 3,
      true,
      p >= 1 / 3 || community.some((c) => c.route === "offer" && c.activated),
    ].forEach((on, i) => {
      if (on && !unlocks[key + i]) {
        unlocks[key + i] = true;
        changed = true;
      }
    });
  }
  if (done() && !awards.includes(season().key)) {
    awards.push(season().key);
    changed = true;
  }
  if (changed) save();
}
const gear = [
  "Traveller’s cloak",
  "Forge gauntlets",
  "Frost helm",
  "Crown of embers",
];
const level = () => 1 + Math.floor(trained() / 5);
function journal() {
  const n = trained(),
    s = streak(),
    days = weekDays(log.map((x) => x.date));
  popup(
    "Soul ledger · " + souls() + " Souls",
    "Level " + level(),
    progress("Experience", n * 100 + " XP · 500 per level", (n % 5) * 20) +
      "<p>Daily · " +
      (log.some((w) => w.date === nowDay()) ? "Complete" : "Train once") +
      " · 100 Souls and XP per training day. Weekly · " +
      days +
      "/" +
      goal +
      " days. Monthly seal · 200 Souls.</p><p>Seals · " +
      (awards.map(esc).join(", ") || "None yet") +
      "</p>" +
      [
        ["First spark", n],
        ["Smith", n >= 3],
        ["Firekeeper", s.best >= 7],
        ["Kingbreaker", awards.some((a) => a.endsWith("-06"))],
        [
          "Keepers of the Flame",
          community.some(
            (c) =>
              c.route === "guard" &&
              c.returned &&
              [c.owner, c.claimant].includes(myId()),
          ),
        ],
      ]
        .map(([name, on]) => tag((on ? "◆ " : "◇ ") + name))
        .join("") +
      gear
        .map((g, i) =>
          btn(
            g + (profile.gear === i ? " · Equipped" : ""),
            "equip(" + i + ")",
            true,
          )
            .replace(
              "<button",
              level() < [1, 2, 4, 8][i]
                ? '<button disabled title="Locked"'
                : "<button",
            )
            .replace(g, g + " · Lv " + [1, 2, 4, 8][i]),
        )
        .join("") +
      btn("Streak & recovery", "recovery()", true),
  );
}
function equip(i) {
  profile.gear = i;
  save();
  render();
  journal();
}
function today() {
  const days = weekDays(log.map((w) => w.date)),
    s = ember(),
    d = nowDay();
  $("panel").innerHTML =
    '<button class="row player" onclick="journal()"><canvas class="face" width="152" height="164" data-i="' +
    hero +
    '"></canvas><span>' +
    esc(profile.name || classes[hero]) +
    " · Lv " +
    level() +
    "<small>" +
    esc(classes[hero]) +
    " · " +
    esc(gear[profile.gear || 0]) +
    "</small></span>" +
    tag("◆ " + s) +
    "</button>" +
    (!saved
      ? '<p role="alert">Storage unavailable. Export a backup before leaving.</p>'
      : "") +
    tag(
      "Week " + days + " / " + goal + " · " + esc(profile.arc || arcs[hero]),
    ) +
    "<h1>" +
    (draft
      ? "Battle in progress"
      : log.some((w) => w.date === d)
        ? "Flame rekindled"
        : protectedDay(d)
          ? esc(breaks[d] || "Rest day")
          : !log.length
            ? "The Awakening"
            : days >= goal
              ? "Weekly goal reached"
              : esc(planName())) +
    "</h1>" +
    (!log.length
      ? "<p>One spark will light the camp. Record your first set to light the fire.</p>"
      : "") +
    btn(
      draft
        ? "Resume workout"
        : !log.length
          ? "Begin your first battle"
          : "Start workout",
      "logForm()",
    ) +
    '<div class="pair">' +
    btn("History", "showLog()", true) +
    btn("Recovery", "recovery()", true) +
    "</div>";
  portraits();
  const portrait = document.querySelector(".player .face");
  if (portrait)
    portrait.style.filter =
      "hue-rotate(" +
      (profile.gear || 0) * 45 +
      "deg) drop-shadow(0 0 " +
      Math.min(level(), 10) +
      "px var(--gold))";
  const fire = document.querySelector(".fire");
  if (fire) fire.style.width = 17 + Math.min(6, s) + "%";
}
