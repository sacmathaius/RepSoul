# RepSoul

Chapter I · The Winter Arc

This standalone prototype opens at Emberhold. Choose the RepSoul menu to play the opening story or restart the simulation. Open /intro/ directly to begin with the character picker storyline.

## Run locally

From this directory run `python3 -m http.server 8000`, then visit http://localhost:8000/ in a browser. No build step or credentials are required.

## Friends guild (optional)

1. Create a project at https://supabase.com.
2. Run `supabase.sql` once in the SQL Editor.
3. Turn on anonymous sign-ins under Authentication settings.
4. Put the Project URL and publishable key in `config.js`.

Then open the menu, choose Friends guild, and share the invite link.

## How to play

Pick a weekly goal of 1 to 7 training days. Finishing it deals 100 damage to the Hollow King, who appears in the last week of winter. The story tutorial is in the menu.

## Exercise data

Exercise names, muscles and equipment come from [free-exercise-db](https://github.com/yuhonas/free-exercise-db) (public domain). Its images are not used.

## Preview scope

Guild members, ember choices and the Hollow King encounter are simulated. You can log your own workouts; they and story progress are saved in the browser on this device. Account login, multiplayer, cloud sync and recovery are planned. No personal records are bundled.

## Data boundaries

Keep workout exports, recovery files, database dumps and secret keys outside this repository. Store server credentials only in the backend environment. The separate Setline app retains its existing history and deployment.
