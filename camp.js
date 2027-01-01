// Each clearing holds the player plus five companions. Page through larger guilds.
const campDemo = !online;
let localParty = [],
  circle = 0,
  previewMonth = 0;
const chapters = [
  [
    "Deep freeze",
    "Lake Huron disappears in a wall of snow. One lantern still burns on the Bruce Trail.",
  ],
  [
    "Snow squall",
    "The white stag has crossed the frozen inlet. Its tracks vanish under fresh snow.",
  ],
  [
    "Sugar snow",
    "Cold nights, warm days. The first maple sap drips into a tin pail beside the forge.",
  ],
  [
    "Breakup",
    "The ice breaks on Georgian Bay. Across the water, the Warden lowers his bridge.",
  ],
  [
    "Green return",
    "White trilliums open beneath the cedars. Smoke rises beyond the ridge.",
  ],
  [
    "Solstice",
    "The longest day has come. Meet the Hollow King at the gate before sunset.",
  ],
  ["High summer", "A loon calls across the bay. The watch begins again."],
  [
    "Fireflies",
    "Tiny sparks drift through the cedars on the last warm nights.",
  ],
  ["First frost", "The first red maples mark the road back to camp."],
  ["Leaf fall", "The trail fades under copper leaves. Restock the woodpile."],
  ["First snow", "A dusting of white settles on the old shield."],
  [
    "Long night",
    "Wind sweeps in from Lake Huron. Carry one ember into the new year.",
  ],
];
const monthAtCamp = () => previewMonth || season().month;
const monthLabel = (m) =>
  new Date(2027, m - 1, 1).toLocaleString("en-CA", { month: "long" });
const guests = () => (campDemo ? localParty : atFire());
const snowMonth = (m) => m <= 3 || m >= 11;
function camp() {
  const month = monthAtCamp(),
    people = guests();
  circle = Math.min(circle, Math.max(0, Math.ceil(people.length / 5) - 1));
  const party = [
    { nickname: profile.name || classes[hero], self: true },
    ...people.slice(circle * 5, circle * 5 + 5),
  ];
  const seats = [
    [32, 55],
    [67, 55],
    [42, 40],
    [57, 40],
    [42, 69],
    [59, 69],
  ];
  const stops = [
    [50, 8, "Chapter gate", "visit(2)"],
    [18, 24, "Recovery cabin", "recovery()"],
    [86, 52, "Training grounds", "trainFromCamp()"],
    [14, 79, "Quest board", "journal()"],
    [83, 83, "Blacksmith", "journal()"],
    [79, 27, "Guild bridge", "visit(1)"],
  ];
  return (
    '<div id="clearing"><canvas id="woods" width="200" height="164" aria-hidden="true"></canvas>' +
    '<canvas class="weather" width="480" height="480" aria-hidden="true"></canvas>' +
    '<button class="hearth" aria-label="Campfire and streak" onclick="recovery()"><i></i></button>' +
    stops
      .map(
        ([x, y, label, action]) =>
          '<button class="landmark" aria-label="' +
          label +
          '" title="' +
          label +
          '" style="left:' +
          x +
          "%;top:" +
          y +
          '%" onclick="' +
          action +
          '"></button>',
      )
      .join("") +
    party
      .map(
        (p, i) =>
          '<button class="seat ' +
          (i ? "" : "self") +
          '" aria-label="' +
          (i ? "View " + esc(p.nickname) : "My character") +
          '" onclick="inspectSeat(' +
          i +
          ')" style="left:' +
          seats[i][0] +
          "%;top:" +
          seats[i][1] +
          '%"><canvas width="26" height="26"></canvas><span>' +
          esc(i ? p.nickname : profile.name || "You") +
          "</span></button>",
      )
      .join("") +
    '<button class="place" onclick="almanac()">' +
    monthLabel(month) +
    " · " +
    chapters[month - 1][0] +
    " ▸</button>" +
    '<button class="party" aria-label="Camp companions" onclick="partyMenu()">+ ' +
    (people.length || "Invite") +
    "</button>" +
    (people.length > 5
      ? '<button class="next" onclick="circle=(circle+1)%Math.ceil(guests().length/5);render()">' +
        (circle + 1) +
        " / " +
        Math.ceil(people.length / 5) +
        " ▸</button>"
      : "") +
    '<button class="audio" onclick="switchSfx()" aria-label="Sound effects" aria-pressed="' +
    !!profile.sound +
    '">' +
    (profile.sound ? "Sound on" : "Sound off") +
    '</button><button id="ambience" class="audio" onclick="toggleAmbience()" aria-label="Camp ambience" aria-pressed="' +
    !!profile.ambience + '">' + (profile.ambience ? "Ambience on" : "Ambience off") +
    "</button></div>"
  );
}
function partyMenu() {
  if (!campDemo) return companions();
  popup(
    "Local preview · sample companions",
    "Around the fire",
    "<p>Try a seat with a sample companion. No invitations are sent. Reload to clear the camp.</p>" +
      localParty
        .map((x, i) =>
          btn(
            "Remove " + esc(x.nickname),
            "localParty.splice(" + i + ",1);visit(0)",
            true,
          ),
        )
        .join("") +
      (localParty.length < 19
        ? '<form id="sample">' +
          field(
            "companion",
            "Companion name",
            'maxlength="18" required value="Friend ' +
              (localParty.length + 1) +
              '"',
          ) +
          '<button class="primary">Add to camp</button></form>'
        : ""),
  );
  if ($("sample"))
    $("sample").onsubmit = (e) => {
      e.preventDefault();
      const nickname = $("companion").value.trim();
      if (!nickname) return;
      localParty.push({ nickname });
      circle = Math.floor((localParty.length - 1) / 5);
      visit(0);
    };
}
function inspectSeat(i) {
  if (!i) return character();
  const guest = guests()[circle * 5 + i - 1];
  if (!guest) return;
  if (!campDemo) return friendCard(roster.indexOf(guest));
  popup(
    "Sample companion",
    esc(guest.nickname),
    "<p>Seated beside you in the Great Lakes camp.</p>" +
      btn("Manage camp", "partyMenu()", true),
  );
}
function almanac() {
  const m = monthAtCamp();
  popup(
    "Georgian Bay · Ontario",
    chapters[m - 1][0],
    "<p>" +
      chapters[m - 1][1] +
      "</p><p>" +
      arcTitle() +
      " · Georgian Bay, Ontario</p>" +
      (campDemo
        ? "<p>Preview the seasons here. Your training dates and boss progress stay the same.</p>" +
          select(
            "seasonDemo",
            "Camp scenery only",
            ["Current month", ...chapters.map((_, i) => monthLabel(i + 1))],
            previewMonth ? monthLabel(m) : "Current month",
          ) +
          btn("See camp", "previewMonth=$('seasonDemo').selectedIndex;visit(0)")
        : "") +
      btn("View current boss", "visit(2)", true),
  );
}
function character() {
  const p = profile;
  popup(
    "Character · Level " + level(),
    esc(p.name || classes[hero]),
    '<div class="identity"><canvas class="face" width="152" height="164" data-i="' +
      hero +
      '"></canvas><div>' +
      tag(classes[hero]) +
      "<p>" +
      esc(p.arc || arcs[hero]) +
      "</p></div></div>" +
      progress("Experience", trained() * 100 + " XP", (trained() % 5) * 20) +
      [
        ["Gear", gear[p.gear || 0]],
        ["Streak", ember() + " days"],
        ["Training days", trained()],
        ["Souls", souls()],
        ["Split", p.split || "Freestyle"],
        ["Weekly goal", goal + " days"],
        ["Experience", p.skill],
        ["Height", p.cm && p.cm + " cm"],
        ["Weight", p.mass && p.mass + " kg"],
        ["Equipment", p.kit?.join(", ") || "All"],
      ]
        .filter((a) => a[1] !== undefined && a[1] !== "")
        .map(
          ([k, v]) =>
            '<div class="stat"><small>' +
            k +
            "</small><span>" +
            esc(v) +
            "</span></div>",
        )
        .join("") +
      btn("Edit character & plan", "setup()") +
      btn("Gear & achievements", "journal()", true) +
      btn("History", "showLog()", true),
  );
  portraits();
}
function campPanel() {
  const days = weekDays(log.map((w) => w.date)),
    d = nowDay();
  const title = draft
    ? "Battle in progress"
    : protectedDay(d)
      ? "Rest day"
      : days >= goal
        ? "Weekly goal reached"
        : log.length
          ? planName()
          : "The Awakening";
  const hint = draft
    ? "Your last set is saved. Pick up where you left off."
    : protectedDay(d)
      ? "Your flame is safe today."
      : days >= goal
        ? "The fire is yours to keep."
        : !log.length
          ? "Complete one workout to earn your first 100 Souls."
          : planName() === "Push"
            ? "Chest, shoulders and triceps"
            : planName() === "Pull"
              ? "Back and biceps"
              : planName() === "Legs"
                ? "Quads, hamstrings and calves"
                : "Your next training session is ready.";
  $("panel").innerHTML =
    '<div class="campline"><button onclick="character()"><b>' +
    esc(profile.name || classes[hero]) +
    "  ›</b>　" +
    classes[hero] +
    " · Lv " +
    level() +
    '</button><button onclick="recovery()">✦ ' +
    (ember() ? ember() + "-day streak" : "Light your flame") +
    "</button></div>" +
    '<div class="cue">' +
    arcTitle() +
    "</div>" +
    '<div class="mission"><h1>' +
    esc(title + (["Push", "Pull", "Legs"].includes(title) ? " day" : "")) +
    "</h1><span>" +
    days +
    " / " +
    goal +
    " this week</span></div><p class=hint>" +
    hint +
    "</p>" +
    '<div class="ticks">' +
    Array.from(
      { length: goal },
      (_, i) => '<i class="' + (i < days ? "lit" : "") + '"></i>',
    ).join("") +
    "</div>" +
    (!saved ? "<p>Storage unavailable. Export before leaving.</p>" : "") +
    btn(
      draft
        ? "Resume workout"
        : !log.length
          ? "Start first workout"
          : "Start workout",
      "logForm()",
    ) +
    '<div class="actions"><button onclick="showLog()">History</button><button onclick="recovery()">Recovery</button><button onclick="setup()">Plan</button></div>';
  paintCamp();
}
function paintCamp() {
  const winter = snowMonth(monthAtCamp());
  document
    .querySelectorAll(".seat canvas")
    .forEach((el, i) =>
      drawCamper(
        el,
        i ? (guests()[circle * 5 + i - 1]?.hero ?? (i + hero) % 6) : hero,
        i === 1 || i === 3 || i === 5,
      ),
    );
  if (winter) snow();
}
function drawCamper(el, index, flip) {
  const g = el.getContext("2d");
  if (flip) {
    g.translate(26, 0);
    g.scale(-1, 1);
  }
  const palette = [
    "#131327",
    "#f9ae6a",
    "#ffe1a5",
    "#8c4c3d",
    ["#bc4334", "#7746ac", "#346fa5", "#985036", "#166d69", "#6463b2"][index],
    ["#ff7750", "#ba8bf4", "#77c7ef", "#ef8647", "#57d59c", "#a4c0fe"][index],
    "#536184",
    "#c3d4ea",
    "#ffc457",
  ];
  function block(x, y, w, h, k) {
    g.fillStyle = palette[k];
    g.fillRect(x, y, w, h);
  }
  block(2, 21, 21, 3, 0);
  block(4, 18, 12, 4, 3);
  block(3, 18, 10, 1, 8);
  block(5, 12, 10, 8, 0);
  block(6, 12, 8, 7, 4);
  block(4, 15, 3, 6, 4);
  block(4, 20, 6, 1, 5);
  block(11, 16, 8, 5, 0);
  block(12, 17, 6, 2, 6);
  block(17, 19, 5, 4, 0);
  block(18, 20, 3, 1, 3);
  block(6, 4, 13, 9, 0);
  block(8, 2, 9, 13, 0);
  block(7, 5, 11, 7, 1);
  block(12, 6, 6, 5, 2);
  block(15, 8, 2, 3, 0);
  block(6, 4, 13, 3, 0);
  block(7, 3, 10, 3, 0);
  block(7, 6, 3, 5, 0);
  if (index === 0 || index === 4) {
    block(7, 5, 12, 2, 4);
    block(5, 6, 4, 2, 5);
    block(3, 8, 4, 2, 4);
    block(9, 5, 9, 1, 5);
    if (index === 4) block(9, 0, 5, 4, 0);
  }
  if (index === 1 || index === 5) {
    block(7, 3, 10, 4, 4);
    block(7, 10, 12, 3, 4);
    block(8, 4, 9, 1, 5);
    if (index === 5) {
      block(7, 3, 11, 10, 6);
      block(10, 6, 9, 5, 0);
      block(15, 7, 2, 3, 5);
    }
  }
  if (index === 2 || index === 3) {
    block(7, 3, 10, 4, 6);
    block(8, 3, 8, 2, 7);
    block(7, 6, 13, 2, 7);
    block(7, 8, 4, 5, 6);
    if (index === 2) {
      block(10, 0, 4, 3, 4);
      block(7, 0, 5, 1, 5);
      block(11, 10, 8, 3, 6);
      block(16, 10, 1, 3, 0);
    } else {
      block(12, 11, 7, 4, 3);
      block(5, 1, 2, 5, 2);
      block(17, 1, 2, 5, 2);
    }
  }
  block(8, 13, 8, 2, 5);
  block(9, 15, 5, 3, 4);
  block(13, 15, 4, 3, 1);
  block(15, 15, 2, 2, 2);
}
const crestArt = new Image();
function drawCrest() {
  const ctx = $("crest").getContext("2d");
  ctx.drawImage(crestArt, 55, 5, 790, 401, 0, 0, 790, 401);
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
crestArt.onload = drawCrest;
crestArt.src = "winter.png";
