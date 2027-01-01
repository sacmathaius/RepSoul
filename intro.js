function opening() {
  location.assign("./opening.html" + location.search);
}
function boot() {
  if (freshHero !== null && /^[0-5]$/.test(freshHero)) {
    hero = +freshHero;
    const u = new URL(location.href);
    u.searchParams.delete("hero");
    history.replaceState(null, "", u);
    save();
  } else if (
    !profile.name &&
    !log.length &&
    !draft &&
    !location.hash &&
    !location.search &&
    !localStorage.getItem("repsoul-opening")
  )
    return location.replace("./opening.html");
  render();
  if (!profile.name || freshHero !== null) {
    setup();
    refresh();
  } else if (friendInvite) companions();
  else if (invite) friends();
  else refresh();
  if ("serviceWorker" in navigator)
    navigator.serviceWorker.register("./sw.js").catch(() => {});
}
