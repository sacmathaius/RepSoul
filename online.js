"use strict";
const online = !!(SUPABASE_URL && SUPABASE_KEY),
  base = SUPABASE_URL.replace(/\/+$/, "");
let invite = new URLSearchParams(location.search).get("join") || "";
const read = (k, d) => {
  try {
    return JSON.parse(localStorage.getItem(k)) ?? d;
  } catch {
    return d;
  }
};
const write = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const auth = online
  ? new AuthClient({
      url: base + "/auth/v1",
      headers: { apikey: SUPABASE_KEY },
      storageKey: "rs-auth-v2",
      flowType: "pkce",
      detectSessionInUrl: true,
    })
  : null;
let session = null,
  feed = [],
  respects = [],
  syncQueue = Promise.resolve();
const myId = () => session?.user?.id;
const unwrap = ({ data, error }) => {
  if (error) throw error;
  return data;
};
async function identify() {
  if (!auth) return;
  session = unwrap(await auth.getSession()).session;
  const old = read("repsoul-auth", null);
  if (!session && old) {
    session = unwrap(
      await auth.setSession({
        access_token: old.access,
        refresh_token: old.refresh,
      }),
    ).session;
    if (session) localStorage.removeItem("repsoul-auth");
  }
}
async function api(path, { method = "GET", body, prefer } = {}) {
  await identify();
  if (!session) throw Error("Sign in first");
  const headers = {
    apikey: SUPABASE_KEY,
    "Content-Type": "application/json",
    Authorization: "Bearer " + session.access_token,
  };
  if (prefer) headers.Prefer = prefer;
  const r = await fetch(base + "/rest/v1/" + path, {
    method,
    headers,
    body: body && JSON.stringify(body),
  });
  const t = await r.text(),
    d = t ? JSON.parse(t) : null;
  if (!r.ok) {
    const e = Error(d?.message || "Server error " + r.status);
    e.code = d?.code;
    throw e;
  }
  return d;
}
let modern = null;
async function currentSchema() {
  if (modern !== null) return modern;
  try {
    await api("camp_players?select=player&limit=0");
    modern = true;
  } catch (e) {
    if (!["PGRST205", "42P01"].includes(e.code)) throw e;
    modern = false;
  }
  return modern;
}
const me = async () =>
  (await api("members?select=nickname,guild_id,goal&user_id=eq." + myId()))[0];
function publishRow(w) {
  const shared = !!guildId && w.shared === guildId;
  return {
    id: w.id,
    user_id: myId(),
    date: w.date,
    name: shared ? w.name : "Training",
    sets: shared ? w.sets : 1,
    reps: shared ? Math.min(999, +w.reps) : 1,
    kg: shared ? w.kg : null,
    shared,
    details: shared
      ? { session: w.session || w.id, summary: summary(w) }
      : null,
  };
}
const outbox = () => "rs-removed-" + myId();
async function push() {
  const mine = await me();
  await currentSchema();
  if (!mine) {
    crew = null;
    guildId = "";
    community = [];
    gifts = [];
    return false;
  }
  const owner = read("rs-owner", null);
  if (owner !== myId()) {
    if (
      !confirm(
        "Connect this device’s training dates and weekly goal to this guild? Only sessions marked for this guild include exercise summaries.",
      )
    )
      throw Error("Guild sync paused");
    write("rs-owner", myId());
  }
  guildId = mine.guild_id;
  await api("members?user_id=eq." + myId(), {
    method: "PATCH",
    body: { goal },
  });
  const removed = read(outbox(), []);
  for (const id of removed) {
    if (!log.some((w) => w.id === id))
      await api("workouts?id=eq." + encodeURIComponent(id), {
        method: "DELETE",
      });
    write(
      outbox(),
      read(outbox(), []).filter((x) => x !== id),
    );
  }
  if (log.length)
    await api("workouts?on_conflict=user_id,id", {
      method: "POST",
      prefer: modern
        ? "resolution=merge-duplicates"
        : "resolution=ignore-duplicates",
      body: modern
        ? log.map(publishRow)
        : log.map((w) => ({
            id: w.id,
            date: w.date,
            name: "Training",
            sets: 1,
            reps: 1,
            kg: null,
          })),
    });
  return true;
}
function sync(deleted = []) {
  if (!online || !session) return;
  if (deleted.length)
    write(outbox(), [...new Set([...read(outbox(), []), ...deleted])]);
  syncQueue = syncQueue
    .then(async () => {
      if (friendEnabled()) await campSync();
      if (await push()) await loadCrew();
      if (modern) await autoBackup();
    })
    .catch((e) => {
      console.warn("Sync pending", e.message);
      if ($("panel"))
        $("panel").insertAdjacentHTML(
          "beforeend",
          "<p>Sync pending. Open Backup & account to retry.</p>",
        );
    });
  return syncQueue;
}
async function loadCrew() {
  const [people, work, shared, c, r, f] = await Promise.all([
    api("members?select=user_id,nickname,goal&order=nickname"),
    modern
      ? api("rpc/activity")
      : api("workouts?select=person:user_id,training_day:date&order=date.desc"),
    api("gifts?order=date.desc"),
    modern ? api("fallen?order=claimed.desc") : [],
    modern ? api("respects?order=day.desc") : [],
    modern ? api("workouts?shared=eq.true&order=date.desc&limit=200") : [],
  ]);
  gifts = shared;
  community = c;
  respects = r;
  feed = f;
  crew = people.some((p) => p.user_id === myId())
    ? people.map((p) => ({
        id: p.user_id,
        nickname: p.nickname,
        goal: p.goal,
        me: p.user_id === myId(),
        dates: work
          .filter((w) => w.person === p.user_id)
          .map((w) => w.training_day)
          .sort(),
      }))
    : null;
  if (!tutorial) render();
}
async function refresh() {
  if (!online) return;
  try {
    await identify();
    if (session) await sync();
  } catch (e) {
    console.warn(e.message);
  }
}
document.addEventListener("visibilitychange", () => {
  document.body.classList.toggle("paused", document.hidden);
  if (!document.hidden) refresh();
});
window.addEventListener("online", refresh);
const failed = (e) =>
  popup(
    "Guild",
    "Could not connect",
    "<p>" + esc(e.message) + "</p>" + btn("Retry", "friends()"),
  );
async function friends() {
  if (!online) return;
  popup("Friends guild", "Loading…", "");
  try {
    await identify();
    if (!emailMember()) return emailGate("guild");
    if (!(await push()))
      return popup(
        "Friends guild",
        invite ? "You’re invited" : "Start a guild",
        '<p>Your nickname, training dates including past dates, and weekly goal are visible to guild members. Exercise summaries require opting in per workout.</p><form onsubmit="enter(event)">' +
          field(
            "nick",
            "Nickname",
            'required maxlength="24" pattern=".*\\S.*"',
          ) +
          '<button class="primary">' +
          (invite ? "Join guild" : "Create guild") +
          "</button></form>",
      );
    await loadCrew();
    const [guild] = await api("guilds?select=code");
    const link = location.origin + location.pathname + "?join=" + guild.code;
    const notices = respects.filter((r) => r.recipient === myId()).length;
    popup(
      "Guild · " + notices + " respects received",
      "Weekly ranks",
      team()
        .sort((a, b) => b.dmg - a.dmg)
        .map((m, i) =>
          btn(
            i + 1 + ". " + esc(m.nickname) + " · " + m.dmg + " DMG",
            "member(" + crew.findIndex((x) => x.id === m.id) + ")",
            true,
          ),
        )
        .join("") +
        "<h2>Shared sessions</h2>" +
        feed
          .slice(0, 20)
          .map(
            (w, i) =>
              "<article>" +
              tag(
                esc(crew.find((m) => m.id === w.user_id)?.nickname || "") +
                  " · " +
                  esc(w.date),
              ) +
              "<p>" +
              esc(w.name) +
              " · " +
              esc(w.details?.summary || "") +
              "</p>" +
              btn("Copy routine", "copyRoutine(" + i + ")", true) +
              "</article>",
          )
          .join("") +
        field("invite", "Invite link", 'readonly value="' + esc(link) + '"') +
        btn("Share invite link", "share()") +
        btn("Show guild QR", "qrInvite()", true) +
        '<canvas id="qr" hidden></canvas>' +
        btn("Refresh", "friends()", true) +
        btn("Leave guild", "leave()", true),
    );
  } catch (e) {
    failed(e);
  }
}
function member(i) {
  const m = crew[i],
    last = m.dates.at(-1);
  let d = nowDay(),
    count = 0;
  const common = (x) => m.dates.includes(x) && log.some((w) => w.date === x);
  if (!common(d)) d = shift(d, -1);
  while (common(d)) {
    count++;
    d = shift(d, -1);
  }
  const available =
    last &&
    last <= shift(nowDay(), -8) &&
    !community.some((c) => c.owner === m.id && c.last_day === last);
  popup(
    "Companion · " + m.goal + " days / week",
    esc(m.nickname),
    "<p>Last training · " +
      esc(last || "—") +
      " · " +
      count +
      " consecutive days together (last 35 days)</p>" +
      feed
        .filter((w) => w.user_id === m.id)
        .slice(0, 5)
        .map(
          (w) =>
            "<p>" +
            esc(w.name) +
            " · " +
            esc(w.details?.summary || "") +
            "</p>",
        )
        .join("") +
      (m.me || !modern
        ? ""
        : btn("Send respect", "reactTo(" + i + ")", true) +
          (available
            ? "<p>One fallen ember. Choose once.</p>" +
              [
                "Consume · +50 after training",
                "Offer · open shrine after training",
                "Guard · +25 on their return",
              ]
                .map((v, j) => btn(v, "collect(" + i + "," + j + ")", true))
                .join("")
            : "")) +
      btn("Guild", "friends()"),
  );
}
function copyRoutine(i) {
  const w = feed[i],
    items = feed
      .filter(
        (x) =>
          x.user_id === w.user_id && x.details?.session === w.details?.session,
      )
      .map((x) => exercise(x.name));
  routines.push({
    id: uid(),
    name: "Guild · " + w.date + " · " + w.name,
    items,
  });
  save();
  alert("Saved to your routines.");
}
async function reactTo(i) {
  try {
    await api("respects", { method: "POST", body: { recipient: crew[i].id } });
    friends();
  } catch (e) {
    failed(e);
  }
}
async function collect(i, j) {
  try {
    await api("rpc/claim_fallen", {
      method: "POST",
      body: { friend: crew[i].id, path: ["consume", "offer", "guard"][j] },
    });
    friends();
  } catch (e) {
    failed(e);
  }
}
async function shareEmber(friend) {
  try {
    await push();
    await api("rpc/share_ember", {
      method: "POST",
      body: { friend, day: nowDay() },
    });
    await loadCrew();
  } catch (e) {
    failed(e);
  }
}
async function enter(ev) {
  ev.preventDefault();
  const nick = $("nick").value.trim();
  ev.target.querySelector("button").disabled = true;
  try {
    await identify();
    if (!emailMember()) return emailGate("guild");
    await api("rpc/" + (invite ? "join_guild" : "create_guild"), {
      method: "POST",
      body: invite ? { invite, nick } : { nick },
    });
    write("rs-owner", myId());
    history.replaceState(null, "", location.pathname);
    invite = "";
    friends();
  } catch (e) {
    failed(e);
  }
}
async function share() {
  const url = $("invite").value;
  try {
    if (navigator.share)
      return await navigator.share({ title: "Join my RepSoul guild", url });
    await navigator.clipboard.writeText(url);
    alert("Link copied");
  } catch (e) {
    $("invite")?.select();
  }
}
async function leave() {
  if (!confirm("Leave this guild? Shared workouts stay on this device."))
    return;
  try {
    await api("members?user_id=eq." + myId(), { method: "DELETE" });
    crew = null;
    community = [];
    gifts = [];
    guildId = "";
    localStorage.removeItem("rs-owner");
    render();
    friends();
  } catch (e) {
    failed(e);
  }
}
