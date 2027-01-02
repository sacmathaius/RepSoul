# RepSoul · Chapter I · Winter Arc

A local-first training RPG. Run `python3 -m http.server 8134` and open http://127.0.0.1:8134/ or serve the root over HTTPS. No frontend build required. For a local-only copy set both constants in config.js to empty strings. The first online load caches the static app for later offline sessions. Increment cacheName in sw.js on each release.

## Before publishing

1. Preserve the existing RepSoul origin and export a JSON backup. This build reads repsoul-v1 and expands old uniform sets when edited. Setline is separate.
2. Test on a staging Supabase project. For a new database run supabase.sql once, then winter.sql and camp.sql once. On the original database apply winter.sql then camp.sql after taking a database backup. It changes the old guild read policy and leaves older workout rows owner-only. Existing clients need updating.
3. Configure the Supabase URL and publishable key in config.js. Keep service credentials off the site. Keep anonymous sign-in disabled. Enable email and password, allow the exact app URL for confirmation links, and configure email delivery for external users.
4. Verify two accounts on separate devices. Join by invitation, check exercise visibility, switch off sharing, test offline changes and reconnect. Verify account recovery using test accounts. Test iPhone Safari and Home Screen installation before rollout.

## How to play

Choose a character and training arc independently. Use the RepSoul menu to edit the plan, choose equipment or change the training day boundary (default 4 a.m.). Save a routine from an open session. To log a custom exercise type its name and press Add. Only checked sets count. Rest seconds can be adjusted during a session. History includes session editing, estimated primary muscle coverage and backdating. Changing units converts the open exercise only. Per-side weights double the plates and count the machine base once.

Training earns 100 XP and Souls once per training day. Five days unlock a level. Weekly progress deals up to 100 raid damage per player. Map unlocks persist across weeks. Each January–June encounter awards one monthly seal worth 200 Souls when the weekly team target is met. June is the Hollow King encounter. The story tutorial is a separate simulation. Streaks count training days. Planned recovery, ember gifts and two automatic monthly freezes bridge gaps.

Guild members see nicknames, goals and training dates. Exercise summaries require per-session consent. Guildmates can send respect, copy shared exercise lists and claim fallen embers after eight days since the last logged workout. Claims are unique per player and last training date. The server uses calendar days for claims. The next inserted training entry activates the claimant's effect. Guard credits a return, consume adds 50 Souls and offer lights the shrine. Activated embers contribute 50 damage in June. Leaving or deleting a guild member removes their associated social records.

## Data and limits

- Local data belongs to this browser. Signing out leaves local workouts intact. Avoid shared browser profiles. JSON exports include personal data. Keep them outside Git. Import previews and recovery points are local. Merge adds missing exercise IDs and keeps local settings. Replace restores the snapshot. Imported exercises default to private.
- Cloud saves are versioned snapshots. Automatic upload is opt-in. On another device preview and restore before editing. Concurrent edits require manual reconciliation. Guild activity refreshes on foreground or reconnect. Social notices are in-app. Friend links are single use. Up to five accepted friends can sit at your fire. Friends see training dates and only explicitly shared exercise summaries. Captured links can be redeemed by whoever opens them first. No background push service is included.
- Plans use equipment, level, exclusion words and goal-based matching. Region labels are estimates. Boss encounters share a rendering and have different names, palettes and short story beats. Gear changes portrait effects. Progress is client-calculated and intended for cooperative play.
- No nutrition module or scanner.

## Tests and attribution

Run `python mobile_test.py` with Python Playwright, a running local server and CHROME pointing to Chromium. Run `node database.test.mjs` with @electric-sql/pglite installed. These checks use isolated sample data and do not contact the production project.

The 897 exercise names and instructions come from [free-exercise-db](https://github.com/yuhonas/free-exercise-db) under its public domain dedication. The bundled browser authentication client is @supabase/auth-js 2.121.0 bundled with esbuild. See AUTH-LICENSE.txt. The app icons use the repository's existing campfire sprite.

## Great Lakes camp

Tap the cabin to rest, the gate for the boss, the bridge for guilds, the noticeboard or forge for rewards and the training rack to walk to the gym. The workout button skips the walk. Tap your own character for your profile. Graphics settings are in the RepSoul menu. Sound is optional and generated locally. Friend challenges and invitations are in-app prompts. The shared counter records consecutive days on which both people trained. No GPS or live weather is collected.

The client detects the camp database schema when authenticated. Before the migration, existing guilds use date-only uploads for new logs. Older data still follows the original database policies. New friend and cloud features require both migrations. Account deletion is excluded. The QR renderer uses qrcode (QR-LICENSE.txt). Silkscreen is bundled under the Open Font License (SILKSCREEN-LICENSE.txt).

## Living Camp release

For a new project apply living.sql once after camp.sql. The existing production project already has this migration. Exact username discovery requires confirmed email, enabling friends and choosing a permanent handle. The inbox checks every minute while camp is visible, and on opening the inbox. A player can send up to 12 requests daily. A declined or cancelled request has a seven-day cooldown from sending. Accepting links still works without usernames.

The gate opens the threat map. The trail and ambient volume advance with the encounter calendar. Shared training damage clears the pass. The bridge opens the weekly guild watch and the board shows daily, weekly and story updates. Recovery follows the training-day reset. The Guild and Boss recordings are original ambient mixes with no music. Camp audio is unchanged.
