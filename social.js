let roster = [],
  friendCode = "",
  friendInvite = new URLSearchParams(location.search).get("friend") || "";
const friendEnabled = () => emailMember() && read("camp-linked-" + myId(), false);
const seatsKey = () => "camp-seats-" + myId();
function atFire() {
  const selected = read(seatsKey(), null);
  if (!selected) return roster.slice(0, 5);
  return selected
    .map((id) => roster.find((p) => p.id === id))
    .filter(Boolean)
    .slice(0, 5);
}
function toggleSeat(i) {
  const ids = atFire().map((m) => m.id),
    id = roster[i].id;
  if (!ids.includes(id) && ids.length === 5)
    return alert("Free a seat first. Your friend will stay on your list.");
  write(
    seatsKey(),
    ids.includes(id) ? ids.filter((x) => x !== id) : ids.concat(id),
  );
  render();
  friendList();
}
function friendPayload() {
  return {
    player: myId(),
    nickname: (profile.name || classes[hero]).slice(0, 24),
    hero,
    goal,
    days: [...new Set(log.map((w) => w.date))].sort().slice(-730),
    posts: log
      .filter((w) => w.friendOwner === myId())
      .slice(-40)
      .reverse()
      .map((w) => ({
        session: w.session || w.id,
        name: w.name,
        date: w.date,
        summary: summary(w),
      })),
  };
}
async function campSync(op = "list", target = null) {
  if (!friendEnabled()) return;
  await api("camp_players?on_conflict=player", {
    method: "POST",
    prefer: "resolution=merge-duplicates",
    body: friendPayload(),
  });
  const data = await api("rpc/camp_action", {
    method: "POST",
    body: { op, target },
  });
  roster = data.friends;
  friendCode = data.code;
  if (!tutorial && page === 0) render();
}
async function companions() {
  if (!online) return partyMenu();
  try {
    await identify();
    if (!emailMember()) return emailGate("camp");
    if (!(await currentSchema()))
      return popup(
        "Camp",
        "Friends pending",
        "<p>Use guild invites while personal friends are awaiting the database update.</p>" +
          btn("Guild invites", "friends()"),
      );
    if (!friendEnabled())
      return popup(
        "Camp · friends",
        "Connect your character",
        "<p>Friends see your name, class, weekly goal and up to 730 training dates. Only workouts you mark for friends include exercise details. Height and weight stay private.</p>" +
          btn("Enable friends", "connectCamp()") +
          btn("Guild instead", "friends()", true) +
          btn("Account & backup", "backups()", true),
      );
    await campSync();
    if (friendInvite)
      return popup(
        "Single-use invitation",
        "Join as friends?",
        "<p>Accept only if you know the sender. Both players can see each other’s training dates and friend-shared sessions.</p>" +
          btn("Accept invitation", "friendAction('accept')") +
          btn("Decline", "clearInvite();friendList()", true),
      );
    friendList();
  } catch (e) {
    socialError(e);
  }
}
function clearInvite() {
  friendInvite = "";
  const u = new URL(location.href);
  u.searchParams.delete("friend");
  history.replaceState(null, "", u);
}
function socialError(e) {
  popup(
    "Camp",
    "Connection issue",
    "<p>" +
      esc(e.message) +
      "</p>" +
      btn("Retry", "companions()") +
      btn("Return to camp", "clearInvite();visit(0)", true),
  );
}
async function connectCamp() {
  try {
    await identify();
    if (!emailMember()) return emailGate("camp");
    if (await currentSchema()) write("camp-linked-" + myId(), true);
    await companions();
  } catch (e) {
    socialError(e);
  }
}
function qrInvite() {
  const url = $("invite").value;
  $("qr").hidden = false;
  window
    .makeQR($("qr"), url, { width: 240, margin: 3 })
    .catch(() => alert("Copy the link instead."));
}
function friendList() {
  const url = location.origin + location.pathname + "?friend=" + friendCode;
  popup(
    "Friends · " + atFire().length + " / 5 seats",
    "Around the fire",
    roster
      .map(
        (m, i) =>
          '<div class="friendline"><button onclick="friendCard(' +
          i +
          ')">' +
          esc(m.nickname) +
          "<small>" +
          esc(classes[m.hero] || "Adventurer") +
          " · " +
          weekDays(m.dates) +
          " / " +
          Number(m.goal) +
          " days" +
          (m.events.some((x) => x.incoming) ? " · ◆" : "") +
          '</small></button><button onclick="toggleSeat(' +
          i +
          ')">' +
          (atFire().includes(m) ? "Unseat" : "Seat") +
          "</button></div>",
      )
      .join("") +
      "<p>Each link connects one friend. Refresh after they accept. A new link cancels the previous one.</p>" +
      field("invite", "Friend link", 'readonly value="' + esc(url) + '"') +
      btn("Share friend link", "share()") +
      '<div class="pair">' +
      btn("Show QR", "qrInvite()", true) +
      btn("New link", "friendAction('renew')", true) +
      '</div><canvas id="qr" hidden></canvas>' +
      btn("Refresh friends", "companions()", true) +
      btn("Guild invites", "friends()", true),
  );
}
async function friendAction(op, i) {
  if (
    op === "remove" &&
    !confirm("Remove this friend and stop sharing with them?")
  )
    return;
  try {
    await campSync(op, op === "accept" ? friendInvite : roster[i]?.id || null);
    if (op === "accept") clearInvite();
    friendList();
  } catch (e) {
    socialError(e);
  }
}
function friendship(m) {
  let n = 0;
  const mine = new Set(log.map((w) => w.date)),
    theirs = new Set(m.dates);
  for (let d = nowDay(); d >= m.since && n < 730; d = shift(d, -1)) {
    if (mine.has(d) && theirs.has(d)) n++;
    else if (d !== nowDay()) break;
  }
  return n;
}
function friendCard(i) {
  const m = roster[i];
  if (!m) return companions();
  const n = friendship(m),
    labels = {
      respect: "Sent respect",
      together: "Wants to train together",
      challenge: "Weekly goal challenge",
    };
  const tier =
    n >= 365
      ? "Legendary companion"
      : n >= 100
        ? "Centurion"
        : n >= 60
          ? "Golden hearth"
          : n >= 30
            ? "Brotherhood"
            : n >= 7
              ? "Shared flame"
              : "Companion";
  const posts = Array.isArray(m.posts)
    ? m.posts.filter((w) => w && typeof w.name === "string")
    : [];
  const challenged = m.events.filter(
    (x) => x.kind === "challenge" && x.day >= monday(),
  );
  popup(
    esc(classes[m.hero] || "Companion") + " · " + tier,
    esc(m.nickname),
    progress(
      "This week",
      weekDays(m.dates) + " / " + Number(m.goal) + " days",
      Math.min(100, (100 * weekDays(m.dates)) / (m.goal || 1)),
    ) +
      "<p>Last training · " +
      esc(m.dates.at(-1) || "—") +
      "<br>Consecutive days trained together · " +
      n +
      "</p>" +
      m.events
        .filter((x) => x.incoming)
        .map((x) => tag(esc(x.day) + " · " + esc(labels[x.kind])))
        .join("") +
      (challenged.length
        ? "<p>Weekly challenge · You " +
          weekDays(log.map((w) => w.date)) +
          "/" +
          goal +
          " · " +
          esc(m.nickname) +
          " " +
          weekDays(m.dates) +
          "/" +
          Number(m.goal) +
          "</p>"
        : "") +
      btn("Send respect", "friendAction('respect'," + i + ")", true) +
      btn("Invite to train today", "friendAction('together'," + i + ")", true) +
      btn(
        "Challenge · weekly goal",
        "friendAction('challenge'," + i + ")",
        true,
      ) +
      "<h2>Shared training</h2>" +
      (posts
        .slice(0, 5)
        .map(
          (w) =>
            "<p>" +
            esc(w.date) +
            " · " +
            esc(w.name) +
            "<br>" +
            esc(w.summary) +
            "</p>",
        )
        .join("") || "<p>No shared sessions yet.</p>") +
      (posts.length
        ? btn("Copy latest routine", "copyFriend(" + i + ")", true)
        : "") +
      btn("Manage seats", "friendList()", true) +
      btn("Remove friend", "friendAction('remove'," + i + ")", true),
  );
}
function copyFriend(i) {
  const p = roster[i].posts.filter((x) => x && typeof x.name === "string");
  routines.push({
    id: uid(),
    name: "Friend · " + roster[i].nickname,
    items: p
      .filter((w) => w.session === p[0].session)
      .map((w) => exercise(w.name.slice(0, 60))),
  });
  save();
  alert("Routine saved.");
}
function graphics() {
  popup(
    "Camp settings",
    "Graphics",
    select(
      "quality",
      "Effects",
      ["Balanced", "Full", "Battery saver"],
      profile.quality,
    ) + btn("Save", "applyGraphics()"),
  );
}
function applyGraphics() {
  profile.quality = $("quality").value;
  save();
  visit(0);
}
function trainFromCamp() {
  const seat = document.querySelector(".self");
  if (
    !seat ||
    profile.quality === "Battery saver" ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    return logForm();
  const walk = seat.animate(
    [{ left: "32%" }, { left: "51%", top: "70%" }, { left: "75%", top: "55%" }],
    { duration: 410, easing: "steps(9)" },
  );
  walk.onfinish = () => {
    if (seat.isConnected && !modal.open) logForm();
  };
}
function arcTitle(d = nowDay()) {
  const md = d.slice(5);
  return md < "03-20" || md >= "12-21"
    ? "Chapter I · Winter Arc"
    : md < "06-21"
      ? "Chapter II · The Awakening"
      : md < "09-23"
        ? "Chapter III · Age of Fire"
        : "Chapter IV · The Fallen Leaves";
}
