import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const db = new PGlite();
const sql = (q) => db.exec(q);
const val = async (q) => (await db.query(q)).rows[0]?.v;
const id = (n) => "00000000-0000-4000-8000-00000000000" + n;
const user = (n) => sql("set request.uid='" + id(n) + "'");
await sql(`create role anon;create role authenticated;create schema auth;
create table auth.users(id uuid primary key,email_confirmed_at timestamptz default now(),is_anonymous boolean default false);
create function auth.uid() returns uuid language sql stable as $$select current_setting('request.uid')::uuid$$;
grant usage on schema auth to authenticated;
insert into auth.users values ('${id(1)}'),('${id(2)}'),('${id(3)}');`);
for (const f of ["supabase.sql", "winter.sql", "camp.sql", "living.sql"])
  await sql(readFileSync(f, "utf8"));
await sql("set role authenticated");
await user(1);
await sql("select create_guild('A')");
const code = await val("select code v from guilds");
await sql(`insert into workouts(id,date,name,sets,reps) values(gen_random_uuid(),current_date-8,'private',1,2);
insert into saves(snapshot) values('{}')`);
await user(2);
await sql("select join_guild('" + code + "','B')");
assert.equal(await val("select count(*) v from workouts"), 0);
assert.equal(await val("select count(*) v from saves"), 0);
assert.equal(await val("select count(*) v from activity()"), 1);
const claim = "select claim_fallen('" + id(1) + "','guard')";
await sql(claim);
await assert.rejects(sql(claim));
await sql(`insert into respects(recipient) values('${id(1)}');
insert into workouts(id,date,name,sets,reps,shared) values(gen_random_uuid(),current_date,'public',2,10,true)`);
assert.equal(await val("select activated v from fallen"), true);
await user(3);
await sql("select create_guild('C')");
assert.equal(await val("select count(*) v from workouts"), 0);
await assert.rejects(sql(claim));
await user(1);
assert.equal(await val("select count(*) v from workouts"), 2);
await sql(
  "insert into workouts(id,date,name,sets,reps) values(gen_random_uuid(),current_date,'return',1,2)",
);
assert.equal(await val("select returned v from fallen"), true);
for (const n of [1, 2, 3]) {
  await user(n);
  await sql(
    "insert into camp_players(player,nickname) values('" +
      id(n) +
      "','player')",
  );
}
await user(1);
const key = await val("select camp_action('list')->>'code' v");
await user(2);
assert.equal(await val("select count(*) v from camp_players"), 1);
await sql("select camp_action('accept','" + key + "')");
assert.equal(
  await val("select jsonb_array_length(camp_action('list')->'friends') v"),
  1,
);
await sql("select camp_action('respect','" + id(1) + "')");
await user(3);
await assert.rejects(sql("select camp_action('accept','" + key + "')"));
await assert.rejects(sql("select camp_action('challenge','" + id(1) + "')"));
await user(1);
assert.equal(
  await val("select camp_action('list') #>> '{friends,0,events,0,kind}' v"),
  "respect",
);
await sql("select camp_action('remove','" + id(2) + "')");
assert.equal(
  await val("select jsonb_array_length(camp_action('list')->'friends') v"),
  0,
);
console.log(
  "Single-use invites, profile privacy, reactions and removal passed",
);

console.log(
  "Guild isolation, privacy, claim uniqueness, activation, return passed",
);
const mail = (action, name="") => val("select camp_mail('"+action+"','"+name+"') v");
await mail("register","Ash");
await user(2);
await assert.rejects(mail("register","ASH"));
await mail("register","snow");
await mail("send","ash");
await user(3);
await mail("register","birch");
await assert.rejects(mail("accept","snow"));
await assert.rejects(sql("select * from camp_requests"));
assert.equal((await mail("list")).items.length,0);
await user(1);
assert.equal((await mail("list")).items[0].handle,"snow");
await mail("accept","snow");
assert.equal(await val("select jsonb_array_length(camp_action('list')->'friends') v"),1);
await assert.rejects(mail("accept","snow"));
await mail("send","birch");
await user(3);
await mail("decline","ash");
await user(1);
await assert.rejects(mail("send","birch"));
await sql("reset role;set role anon");
await assert.rejects(mail("list"));
console.log("Private inbox, unique names, acceptance and decline passed");
await db.close();
