const safeKey = "rs-safety",
  cloudKey = () => "rs-version-" + myId();
let incoming;
const isId = (v) =>
  typeof v === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const isDay = (d) =>
  typeof d === "string" && /^20\d\d-\d\d-\d\d$/.test(d) && shift(d, 0) === d;
function validate(d) {
  const check = (b) => {
    if (!b) throw Error("Invalid RepSoul backup. No data changed.");
  };
  check(
    d &&
      Array.isArray(d.log) &&
      [1, 2, 3, 4, 5, 6, 7].includes(d.goal) &&
      (!d.version || d.version === 2),
  );
  check(new Set(d.log.map((w) => w.id)).size === d.log.length);
  const move = (w, history) => {
    check(
      isId(w.id) &&
        (!w.session || isId(w.session)) &&
        typeof w.name === "string" &&
        w.name.trim() &&
        w.name.length <= 60 &&
        (!w.unit || ["lb", "kg"].includes(w.unit)),
    );
    if (history)
      check(
        isDay(w.date) &&
          Number.isInteger(w.sets) &&
          w.sets > 0 &&
          w.sets <= 99 &&
          +w.reps > 0 &&
          (w.kg == null || +w.kg >= 0),
      );
    if (!history || w.rows)
      check(
        Array.isArray(w.rows) &&
          (!history || w.rows.length === w.sets) &&
          w.rows.every(
            (r) => r && types.includes(r.type) && (!history || valid(w, r)),
          ),
      );
  };
  d.log.forEach((w) => move(w, true));
  if (d.draft) {
    check(
      isId(d.draft.id) && isDay(d.draft.date) && Array.isArray(d.draft.items),
    );
    d.draft.items.forEach((w) => move(w, false));
  }
  for (const r of d.routines || []) {
    check(isId(r.id) && typeof r.name === "string");
    r.items.forEach((w) => move(w, false));
  }
  const p = d.profile || {};
  check(
    Array.isArray(d.routines || []) &&
      Array.isArray(d.awards || []) &&
      (d.awards || []).every((x) => /^20\d\d-0[1-6](-finale)?$/.test(x)) &&
      Number.isInteger(d.hero ?? 0) &&
      (d.hero ?? 0) >= 0 &&
      (d.hero ?? 0) < 6,
  );
  check(
    typeof p === "object" &&
      Array.isArray(p.rest || []) &&
      Array.isArray(p.kit || []) &&
      (!p.split || Object.hasOwn(splits, p.split)) &&
      (!p.avoid || typeof p.avoid === "string"),
  );
  return d;
}
function download(csv = false) {
  const cell = (x) =>
    '"' +
    String(x ?? "")
      .replace(/^[\s]*[=+@-]/, "'$&")
      .replaceAll('"', '""') +
    '"';
  const body = csv
    ? [
        "Date,Session,Exercise,Set,Unit,Load,Base,Per side,Reps or seconds,Type,RIR,RPE,Group",
        ...log.flatMap((w) =>
          rows(w).map((r, i) =>
            [
              w.date,
              w.session || w.id,
              w.name,
              i + 1,
              w.unit || "kg",
              r.weight,
              w.base,
              w.side,
              r.reps,
              r.type,
              r.rir,
              r.rpe,
              w.group,
            ]
              .map(cell)
              .join(","),
          ),
        ),
      ].join("\r\n")
    : JSON.stringify(state());
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([body], { type: csv ? "text/csv" : "application/json" }),
  );
  a.download = "RepSoul-" + nowDay() + (csv ? ".csv" : ".json");
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
function preview(data) {
  try {
    incoming = validate(data);
    const ids = new Set(log.map((w) => w.id));
    popup(
      "Backup preview",
      incoming.log.length + " exercise entries",
      "<p>" +
        incoming.log.filter((w) => !ids.has(w.id)).length +
        " new entries. Merge keeps local settings, drafts and conflicting entries. Replace restores the complete snapshot. A recovery point is saved first. Imported exercises are private.</p>" +
        btn("Merge history", "restore(false)") +
        btn("Replace local save", "restore(true)", true) +
        btn("Cancel", "backups()", true),
    );
  } catch (e) {
    alert(e.message);
  }
}
function restore(replace) {
  if (
    replace &&
    !confirm("Replace your local save including any current draft?")
  )
    return;
  try {
    const d = structuredClone(incoming);
    d.log.forEach((w) => ((w.shared = null), (w.friendOwner = null)));
    if (d.draft) d.draft.shared = d.draft.friendShare = false;
    const merged = replace
      ? d
      : {
          ...state(),
          log: log.concat(d.log.filter((w) => !log.some((x) => x.id === w.id))),
        };
    validate(merged);
    write(safeKey, state());
    if (session && replace)
      write(outbox(), [
        ...new Set([...read(outbox(), []), ...log.map((w) => w.id)]),
      ]);
    write(KEY, merged);
    location.reload();
  } catch (e) {
    alert(e.message);
  }
}
function backups() {
  popup(
    "Your data",
    "Backup & account",
    btn("Export JSON", "download()") +
      btn("Export CSV", "download(true)", true) +
      '<label class="field">Import JSON<input type="file" id="import" accept=".json,application/json"></label>' +
      (read(safeKey, null)
        ? btn("Preview recovery point", "preview(read(safeKey,null))", true)
        : "") +
      '<div id="account"></div>',
  );
  $("import").onchange = async (e) => {
    try {
      const f = e.target.files[0];
      if (f) preview(JSON.parse(await f.text()));
    } catch {
      alert("Cannot read backup");
    }
  };
  if (online) accountPanel();
}
async function accountPanel() {
  try {
    await identify();
    if (!$("account")) return;
    const guest = session?.user.is_anonymous;
    if (session) await currentSchema();
    if (!$("account")) return;
    $("account").innerHTML =
      "<h2>" +
      esc(session?.user.email || (guest ? "Guest" : "Connect account")) +
      "</h2>" +
      (!session
        ? btn("Sign in with email", "emailGate('backup')")
        : guest
          ? field("email", "Email", 'type="email" autocomplete="email"') +
            btn("Link email", "login()")
          : "") +
      (session && !modern
        ? "<p>Cloud saves pending. Use JSON backup above.</p>" +
          btn("Sign out", "exitAccount()", true)
        : session
          ? "<p>Cloud saves include your training history, settings and draft. Open the cloud save on a new device before enabling automatic backup.</p>" +
            btn("Preview cloud save", "cloudRead()", true) +
            btn("Back up now", "cloudWrite(true)", true) +
            btn(
              read("auto-" + myId(), false)
                ? "Disable automatic backup"
                : "Enable backup after workouts",
              "toggleCloud()",
              true,
            ) +
            btn("Sync guild now", "refresh()", true) +
            btn("Sign out", "exitAccount()", true)
          : "");
  } catch (e) {
    if ($("account")) $("account").textContent = e.message;
  }
}
const emailMember = () => !!session?.user?.email && !session.user.is_anonymous;
function emailGate(destination, create = false) {
  if (session?.user?.is_anonymous) return backups();
  const pending = friendInvite || invite;
  popup(
    destination === "guild"
      ? "Guild"
      : destination === "camp"
        ? "Camp · friends"
        : "Cloud backup",
    create ? "Create an account" : "Sign in with email",
    "<p>" +
      (pending
        ? "Sign in to review the invitation. You decide whether to join."
        : destination === "backup"
          ? "Use your RepSoul email to access your saves."
          : "Use your RepSoul account to invite friends. Your workout details stay private unless you share them.") +
      '</p><form id="mailForm">' +
      field(
        "email",
        "Email",
        'required type="email" autocomplete="email" autocapitalize="none"',
      ) +
      field(
        "pass",
        "Password",
        'required type="password" autocomplete="' +
          (create
            ? 'new-password" minlength="8" placeholder="At least 8 characters"'
            : 'current-password"'),
      ) +
      '<p id="mailStatus" role="status" hidden></p><button class="primary" type="submit">' +
      (create ? "Create account" : "Sign in") +
      "</button></form>" +
      btn(create ? "Already registered? Sign in" : "Create account", "", true) +
      (create ? "" : btn("Email me a sign-in link", "login()", true)),
  );
  const form = $("mailForm"),
    status = $("mailStatus");
  form.nextElementSibling.onclick = () => {
    const email = $("email").value;
    emailGate(destination, !create);
    $("email").value = email;
  };
  form.onsubmit = async (event) => {
    event.preventDefault();
    const submit = form.querySelector("button");
    if (submit.disabled) return;
    submit.disabled = true;
    status.hidden = false;
    status.textContent = create ? "Creating account…" : "Signing in…";
    try {
      const credentials = {
        email: $("email").value.trim(),
        password: $("pass").value,
      };
      const result = unwrap(
        await (create
          ? auth.signUp({
              ...credentials,
              options: { emailRedirectTo: location.origin + location.pathname },
            })
          : auth.signInWithPassword(credentials)),
      );
      if (!result.session) {
        form.reset();
        status.textContent =
          "Check your inbox and spam folder for a confirmation link. After confirming, return here and sign in. Already registered? Sign in below.";
        return;
      }
      session = result.session;
      form.reset();
      if (!modal.open || !form.isConnected) return;
      if (destination === "camp") return companions();
      if (destination === "guild") return friends();
      backups();
    } catch (e) {
      status.textContent = e.message;
    } finally {
      submit.disabled = false;
    }
  };
}
async function login() {
  const input = $("email"),
    status = $("mailStatus");
  if (!input.value.trim() || !input.checkValidity())
    return alert("Enter an email address.");
  const report = (message) => {
    if (!status) return alert(message);
    status.hidden = false;
    status.textContent = message;
  };
  try {
    const email = input.value.trim(),
      redirectTo = location.origin + location.pathname;
    unwrap(
      await (session?.user.is_anonymous
        ? auth.updateUser({ email }, { emailRedirectTo: redirectTo })
        : auth.signInWithOtp({
            email,
            options: { emailRedirectTo: redirectTo, shouldCreateUser: false },
          })),
    );
    report(
      "Open the email link in this browser. Then return to this tab and tap Invite again.",
    );
  } catch (e) {
    report(e.message);
  }
}
async function cloudRead() {
  try {
    const [d] = await api("saves?select=version,snapshot");
    if (!d) return alert("No cloud save yet.");
    preview(d.snapshot);
  } catch (e) {
    alert(e.message);
  }
}
async function cloudWrite(manual = false) {
  try {
    const [current] = await api("saves?select=version,updated");
    if (current && current.version !== read(cloudKey(), 0)) {
      if (!manual)
        throw Error("Cloud changed. Preview it before backing up again.");
      if (
        !confirm(
          "A different cloud version exists. Overwrite it with this device? Cancel to preview it first.",
        )
      )
        return;
    }
    const v = current?.version || 0;
    const result = await api("saves" + (v ? "?version=eq." + v : ""), {
      method: v ? "PATCH" : "POST",
      prefer: "return=representation",
      body: {
        snapshot: state(),
        version: v + 1,
        updated: new Date().toISOString(),
      },
    });
    if (!result.length) throw Error("Cloud changed. Preview before retrying.");
    write(cloudKey(), v + 1);
    if (manual) alert("Backup saved.");
  } catch (e) {
    if (manual) alert(e.message);
    else throw e;
  }
}
async function autoBackup() {
  if (read("auto-" + myId(), false)) await cloudWrite();
}
function toggleCloud() {
  write("auto-" + myId(), !read("auto-" + myId(), false));
  accountPanel();
}
async function exitAccount() {
  if (
    !confirm(
      "Local workouts stay visible on this device. Unlinked guest access will be lost. Continue?",
    )
  )
    return;
  try {
    localStorage.removeItem("auto-" + myId());
    unwrap(await auth.signOut({ scope: "local" }));
    location.replace(location.pathname);
  } catch (e) {
    alert(e.message);
  }
}
boot();
