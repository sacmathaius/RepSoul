# RepSoul

Chapter I · The Winter Arc

This standalone prototype opens at Frostgate. Choose the RepSoul menu to play the opening story or restart the simulation. Open /intro/ directly to begin with the character picker storyline.

## Run locally

From this directory run `python3 -m http.server 8000`, then visit http://localhost:8000/ in a browser. No build step or credentials are required.

## Preview scope

Guild members, ember choices and the Hollow King encounter are simulated. You can log your own workouts; they and story progress are saved in the browser on this device. Account login, multiplayer, cloud sync and recovery are planned. No personal records are bundled.

## Data boundaries

Keep workout exports, recovery files, database dumps and secret keys outside this repository. Store server credentials only in the backend environment. The separate Setline app retains its existing history and deployment.
