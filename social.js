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
  if (!modal.open) mailRequest().catch(()=>{});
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
    if (incomingCount()) return openMail();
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
    inboxLink() + roster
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

// Username lookup is opt-in and exact. Never send a roster or workout with a request.
let mailState = null, mailSerial = 0;
function incomingCount() {
  return mailState?.owner === myId() && friendEnabled()
    ? mailState.items.filter(r => r.incoming).length : 0;
}
function updateBadge() {
  const button = document.querySelector(".party");
  if (!button) return;
  const count = incomingCount();
  button.textContent = count ? "Inbox · " + count : "+ " + (guests().length || "Invite");
  button.setAttribute("aria-label", count ? count + " friend requests" : "Camp companions");
}
async function mailRequest(action="list", username="") {
  if (!friendEnabled()) return;
  const owner = myId(), serial = ++mailSerial;
  const result = await api("rpc/camp_mail", {method:"POST",body:{action,username}});
  if (serial !== mailSerial || owner !== myId()) return;
  if (action !== "find") {
    mailState = {...result,owner};
    updateBadge();
  }
  return result;
}
function inboxLink(){
  const count=incomingCount();
  return btn(count ? "Inbox · "+count+" incoming" : "Find friends & inbox","openMail()",true);
}
async function openMail(action="list", name="") {
  if (!friendEnabled()) return companions();
  const value = name || $("campHandle")?.value.trim().replace(/^@/,"") || "";
  if (action === "register" && !confirm("Use @"+value.toLowerCase()+" as your permanent friend username?")) return;
  popup("Companions","Checking inbox…",'<p id="waitingMail" role="status">Connecting to camp…</p>');
  const marker=$("waitingMail");
  try {
    const result=await mailRequest(action,value);
    if(action==="accept") await campSync();
    if(!modal.open || marker!==$("waitingMail") || !result) return;
    if(action==="find") {
      const key=result.match;
      if(!/^[a-z0-9_]{3,20}$/.test(key)) throw Error("Check the username");
      return popup("Player found","@"+key,"<p>Once accepted, both friends can see training dates and workouts shared with friends.</p>"+
        btn("Send friend request","openMail('send','"+key+"')")+btn("Back","openMail()",true));
    }
    const {items,handle}=result;
    const notifications=roster.flatMap(m=>m.events.filter(e=>e.incoming).map(e=>
      '<p>'+esc(m.nickname)+' · '+esc(({challenge:"Challenge",respect:"Respect",together:"Train together"})[e.kind]||e.kind)+' · '+esc(e.day)+'</p>'));
    const fieldHtml=field("campHandle",handle?"Exact username":"Choose a permanent username",'autocomplete="off" autocapitalize="none" maxlength="21" placeholder="e.g. winter_fox"');
    popup("Companions"+(handle?" · @"+esc(handle):""),"Inbox",
      (action==="accept"?"<p>Friend added. Open Around the fire to choose their seat.</p>":"")+
      items.map(({handle:h,incoming})=>{
        if(!/^[a-z0-9_]{3,20}$/.test(h)) return "";
        const control=(label,op)=>btn(label,"openMail('"+op+"','"+h+"')",true);
        return '<p>@'+h+(incoming?' wants to join your fire.':' · Request sent')+'</p>'+
          (incoming?'<div class="pair">'+control("Accept","accept")+control("Decline","decline")+'</div>':control("Cancel request","cancel"));
      }).join("")+
      (items.some(i=>i.incoming)?"<p>Accept only people you know. Friends see training dates and friend-shared sessions.</p>":"")+
      notifications.join("")+(!items.length&&!notifications.length?"<p>No new requests or reactions.</p>":"")+
      (handle?fieldHtml+btn("Find player","openMail('find')"):
      "<p>Optional. Use 3–20 letters, digits or underscores. People who know this exact name can send requests.</p>"+fieldHtml+btn("Claim username","openMail('register')"))+
      btn("Around the fire","friendList()",true)+btn("Refresh inbox","openMail()",true));
  } catch(e) {
    if(modal.open && marker===$("waitingMail"))
      popup("Inbox","Couldn’t complete request","<p>"+esc(e.message)+"</p>"+btn("Try again","openMail()")+btn("Friend links","friendList()",true));
  }
}
setInterval(()=>{
  if(!document.hidden && !modal.open && page===0 && !tutorial && friendEnabled() && navigator.onLine)
    mailRequest().catch(()=>{});
},60000);
