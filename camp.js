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
function recoveringToday() {
  const today = nowDay();
  return !draft && log.some(w => w.date === today);
}
// A suspended phone may resume after the player's chosen day boundary.
function refreshRecovery() {
  const seat = document.querySelector(".seat.self");
  if (seat && !document.hidden && (seat.classList.contains("sleeping") !== recoveringToday() || $("clearing").dataset.day !== nowDay()))
    render();
}
document.addEventListener("visibilitychange", refreshRecovery);
window.addEventListener("pageshow", refreshRecovery);
setInterval(refreshRecovery, 60000);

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
    [50, 9, "Boss", "visit(2)", "gate"],
    [18, 24, "Recovery cabin", "recovery()"],
    [86, 52, "Training grounds", "trainFromCamp()"],
    [14, 79, "Notice board", "noticeBoard()"],
    [83, 83, "Blacksmith", "journal()", "forge"],
    [79, 27, "Guild", "visit(1)", "bridge"],
  ];
  return (
    '<div id="clearing"><canvas id="woods" width="200" height="164" aria-hidden="true"></canvas>' +
    '<canvas class="weather" width="480" height="480" aria-hidden="true"></canvas>' +
    '<button class="hearth" aria-label="Campfire and streak" onclick="recovery()"><i></i></button>' +
    stops
      .map(
        ([x, y, label, action, portal]) =>
          '<button class="landmark ' + (portal || "") + '" aria-label="' +
          label +
          '" title="' +
          label +
          '" style="left:' +
          x +
          "%;top:" +
          y +
          '%" onclick="' +
          action +
          '">' + (portal && portal !== 'forge' ? '<span>' + label + '</span>' : '') + '</button>',
      )
      .join("") +
    party
      .map(
        (p, i) =>
          '<button class="seat ' +
          (i ? "" : recoveringToday() ? "self sleeping" : "self") +
          '" aria-label="' +
          (i ? "View " + esc(p.nickname) : recoveringToday() ? "My character, sleeping" : "My character") +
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
        ["Status", campStatus()],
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
  const title = campStatus()==="Away" ? "Welcome back" : recoveringToday() ? "Recovering" : draft
    ? "Battle in progress"
    : protectedDay(d)
      ? "Rest day"
      : days >= goal
        ? "Weekly goal reached"
        : log.length
          ? planName()
          : "The Awakening";
  const hint = recoveringToday() ? "Workout saved. Your character is resting by the fire." : draft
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
  lightCamp();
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
  if (winter || [4,5].includes(monthAtCamp())) snow();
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
  if (el.closest(".sleeping")) {
    // A bedroll, pillow, closed eye and a quilt in the hero's class colours.
    block(1,20,24,3,0);
    block(0,16,11,5,0);
    block(1,17,9,3,7);
    block(2,11,10,8,0);
    block(4,9,7,3,0);
    block(4,13,7,5,1);
    block(6,13,5,4,2);
    block(7,15,3,1,0);
    block(3,11,8,2,4);
    block(4,11,5,1,5);
    block(2,12,2,4,4);
    block(11,14,10,7,0);
    block(9,16,15,6,0);
    block(10,17,13,4,4);
    block(12,15,8,4,4);
    block(12,15,7,1,5);
    block(10,17,3,4,5);
    block(20,17,2,3,5);
    block(11,17,1,4,8);
    return;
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

// Calendar progression follows the same local reset as workouts.
function threat() {
  const date=nowDay(), {month,live}=season(date);
  const days=new Date(+date.slice(0,4),month,0).getDate();
  const start=month===3 && +date.slice(-2)>=14?14:1;
  const end=month===3 && start===1?13:days;
  const elapsed=+date.slice(-2)-start;
  const ratio=live && !done()?elapsed/(end-start):0;
  const reports=[
    "Scouts found deep tracks below the northern gate.",
    "The sentries heard iron scraping on the ridge.",
    "The river ice cracked. Something crossed before dawn.",
    "The watch fires have gone out along the lower road.",
    "The last scout is inside the walls. Hold the line."
  ];
  return {ratio,report:!live?"The pass is quiet until January.":done()?"The road is clear. Your guild earned this seal.":reports[Math.min(4,Math.floor(elapsed/7))]};
}
function threatMap(){
  const {ratio,report}=threat(), {live,month}=season();
  const color=done()?"#7bf5bf":"#ff6066";
  const path="M200 84 Q230 109 196 130 T190 175 Q208 190 184 210 T170 251 Q205 273 220 288 T202 336";
  return '<div class="pass"><svg viewBox="0 0 400 380" aria-hidden="true">'+
    '<path d="'+path+'" fill="none" stroke="#08091d" stroke-width="10"/>'+
    '<path d="'+path+'" fill="none" stroke="#c2c5e0" stroke-dasharray="4 9" stroke-width="4"/>'+
    '<path id="trail" d="'+path+'" fill="none" stroke="'+color+'" stroke-width="5" pathLength="100" stroke-dasharray="'+(ratio*100)+' 101"/>'+
    (live&&!done()?'<g id="pursuer"><circle r="18" fill="#ff264d55"/><path d="M0 -11L11 0 0 11 -11 0Z" fill="#ff5663" stroke="#ffe3bf" stroke-width="3"/></g>':'')+
    '<path d="M188 348L202 332 216 348V363H188Z" fill="#ffc45a" stroke="#291722" stroke-width="4"/></svg>'+
    '<span class="north">North gate</span><span class="south">Camp</span></div>'+
    '<div class="scout">'+tag("Scout report · Week of "+monday())+
    '<h1>'+(done()?"Pass secured":live?"The approaching dark":"The long watch")+'</h1><p>'+report+'</p></div>'+
    (live?progress("Guild damage",dealt()+" / "+maxHp(),100*dealt()/maxHp(),!done()):"")+
    '<div class="strip"><small>Each weekly goal deals up to 100 damage. '+(live?"The trail advances with the date.":"Raids resume in January.")+'</small></div>';
}
function placeThreat(){
  const path=$("trail"), marker=$("pursuer");
  if(!path||!marker)return;
  const p=path.getPointAtLength(path.getTotalLength()*threat().ratio);
  marker.setAttribute("transform","translate("+p.x+" "+p.y+")");
}
function weeklyWatch(){
  const members=team(), total=members.reduce((a,m)=>a+m.goal,0);
  const count=members.reduce((a,m)=>a+Math.min(m.goal,m.days),0);
  return progress(count===total?"Watch complete":"Weekly watch",count+" / "+total+" days",100*count/total)+
    '<div class="strip"><small>Through '+shift(monday(),6)+' · Each player fills their own training days. Planned rest keeps your flame safe.</small></div>';
}
function noticeBoard(){
  const trainedToday=log.some(w=>w.date===nowDay());
  const task=trainedToday?"Done · 100 Souls for today’s training":protectedDay(nowDay())?"Rest day · Your flame is protected":"Train once today · 100 Souls";
  popup("Village notices · "+nowDay(),"Notice board",tag("Today")+
    "<p>"+task+"</p>"+weeklyWatch()+"<p>"+chapters[monthAtCamp()-1][1]+"</p>"+
    tag("Scouts")+"<p>"+threat().report+"</p>"+btn("See the pass","visit(2)",true)+
    btn("Guild challenge","visit(1)",true)+(online?btn("Friends & requests","companions()",true):"")+
    btn("Equipment & rewards","journal()",true));
}
function campStatus() {
  if(draft)return "Training";
  if(recoveringToday())return "Recovering";
  if(protectedDay(nowDay()))return "Resting";
  if(log.length && log.every(w=>w.date<=shift(nowDay(),-8)))return "Away";
  return "Ready";
}
function lightCamp(){
  updateBadge();
  const clearing=$("clearing");
  const ratio=dealt()/maxHp();
  for (const [key,lit] of [["forge",trained()>=3||ratio>=1/3],["bridge",ratio>=2/3],["gate",done()||ratio>=1]]) {
    if(lit) clearing.querySelector("."+key)?.classList.add("litDoor");
  }
  if(campStatus()==="Away") clearing.querySelector(".self").classList.add("away");
  clearing.dataset.season=monthAtCamp();
  clearing.dataset.day=nowDay();
}
