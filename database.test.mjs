import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const db = new PGlite();
const sql = (q) => db.exec(q);
const val = async (q) => (await db.query(q)).rows[0]?.v;
const id = (n) => "00000000-0000-4000-8000-00000000000" + n;
const user = (n) => sql("set request.uid='" + id(n) + "'");
await sql(`create role anon;create role authenticated;create schema auth;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$select current_setting('request.uid')::uuid$$;
grant usage on schema auth to authenticated;
insert into auth.users values ('${id(1)}'),('${id(2)}'),('${id(3)}');`);
for (const f of ["supabase.sql", "winter.sql"])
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
await sql("select delete_player()");
assert.equal(await val("select count(*) v from members"), 0);
console.log(
  "Guild isolation, privacy, claim uniqueness, activation, return and account deletion passed",
);
await db.close();
