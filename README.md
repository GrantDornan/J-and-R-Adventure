# Josephine and Ramona Adventure

Play as Josephine, meet Ramona, and spend as long as you like exploring Pinecrest. From the meadow, take the main bridge into Fernwood, climb to the lookout, take the Valley View spur, then follow the trail down to Willow Lake and cross the lower bridge to return. The loop has walkable crossings throughout.

## Run locally

Use Node.js 22.12 or later with npm. Run these commands from the `j-and-r-adventure` folder.

```sh
npm ci
npm run dev
```

Open [the local game](http://localhost:5173/j-and-r-adventure/). For a production check, build and preview the app.

```sh
npm run build
npm run preview
```

Open [the production preview](http://localhost:4173/j-and-r-adventure/). The first visit downloads two models totaling about 35.5 MB. The loading screen shows their progress.

## Controls

| Action | Keyboard and mouse | Switch Pro Controller | Touch |
| --- | --- | --- | --- |
| Move and run | WASD, hold Shift to run | Left stick, tilt fully to run | Left thumbstick, push fully to run |
| Look | Drag or use arrow keys | Right stick | Drag on the right side |
| Jump | Space | Bottom face button (B) | Jump |
| Trick | F | Left face button (Y) | Trick |
| Gem Journal or Math Textbook | J | Top face button (X) | Journal or textbook button |
| Pause or resume | Esc | + / Start | Pause, then Keep exploring |
| Navigate and confirm | Tab, then Enter | D-pad, then bottom face button | Tap |

Stand still to start a trick. Moving cancels it. Pause to review controls, adjust the three audio channels, replay the introduction, or reunite both characters in the meadow. Some browsers only expose a connected controller after a button press. Physical face positions follow the [standard browser gamepad layout](https://www.w3.org/TR/gamepad/).

## Game modes

**Explore Pinecrest** starts the original Josephine and Ramona Adventure. **Crystal Peaks: A Junior Gemologist’s Adventure** opens the gem hunt on the same map. **Pinecrest Math Quest** offers four arithmetic hunts. Use **Pause → Main menu** to switch modes.

## Crystal Peaks gem hunt

Find eight gems along the trails and eight tucked away off the trails. Walk up to a gem to add it to the Gem Journal and see a celebration. The journal records where you found each specimen in Pinecrest and links to sources for its real-world facts.

After collecting all 16, follow the arrow to the wooden pier at Willow Lake. Walk to the end of the pier to start the show. The **Music** setting also controls the show’s fanfare.

Choose **Continue gem hunt** to load the discoveries from this browser. Choose **New game** in the Crystal Peaks menu and confirm to clear the journal and make the lake show available again after the next complete hunt.

[Specimen facts and Pinecrest placements](src/gems/specimens.ts) are editable data. Keep each specimen ID stable when adjusting a fact or moving a gem so existing journal progress still matches.

## Pinecrest Math Quest

Choose a level and follow the bright beams to 16 stations. Walk up to a symbol to see its question. You can try again, or choose **Come back later** and return to it. Open the **Math Textbook** to see your solved problems. After all 16, follow the arrow to the mountain peak for the fireworks.

Each level has its own browser save. **Continue hunt** keeps the questions and answers in place. **New hunt** asks before replacing that level with a freshly generated set. Edit [station placements](src/math/stations.ts) and [problem generation](src/math/problems.ts) to tune the hunt.

## Clip mapping

| Character | Action | Meshy export clips |
| --- | --- | --- |
| Josephine | Idle, walk, run | `Idle_7`, `Walking`, `Running` |
| Josephine | Jump | `Jump_Over_Obstacle_2_inplace` |
| Josephine | Studio introduction | `Wave_One_Hand` |
| Josephine | Shuffled tricks | `jumping_jacks`, `FunnyDancing_01`, `Victory_Fist_Pump`, `Wave_One_Hand`, `air_squat`, `push_up_to_idle`, `ymca_dance`, `Cardio_Dance` |
| Ramona | Idle, walk, run and fly-by | `dog_idle`, `dog_walk`, `dog_run` |
| Ramona | Investigate and react | `dog_chigouliang`, `dog_yaoweiba` |

Ramona walks over to an interest point and plays the head-down eating clip as a sniff. Each rig has a gameplay transform above its animated skeleton. The mixer pins horizontal translation on the hip or spine root, preserves regular vertical motion, and lets the jump controller provide Josephine’s elevation. [Full GLB inventory](ASSETS.md).

## Tune or replace the world

- [src/tuning.ts](src/tuning.ts) holds speeds, jump, camera, scale, and follow, curiosity, and fly-by timing.
- [src/companion.ts](src/companion.ts) contains Ramona’s state transitions and safe-route following.
- [src/world/landscape.ts](src/world/landscape.ts) defines the meadow spawn, trail, crossing locations, geometry heights, obstacles, and interest points. [src/world/scenery.ts](src/world/scenery.ts) adds props and vegetation.
- Keep the [Ground interface](src/ground.ts) when replacing the terrain. [src/world/index.ts](src/world/index.ts) connects the scene and ground to the game. Input, camera, and character controllers are independent of how the terrain is drawn.
- [src/characters.ts](src/characters.ts) defines the GLB paths and animation mapping. [src/main.ts](src/main.ts) stages the screens, while [src/input.ts](src/input.ts) maps the three devices to common actions.

## Publish on GitHub Pages

1. Put this folder’s contents at the root of the GitHub repository. Commit both original GLBs with the files, including the lockfile and `.github/workflows/pages.yml`.
2. In the repository, open **Settings → Pages** and select **GitHub Actions** as the publishing source.
3. In **Actions → Publish game to Pages**, choose **Run workflow** on the default branch. GitHub reports the deployment URL after the job succeeds.

The manual workflow uses the GitHub repository name, including its capitalization, as the Vite base for `dist/`. For example, `J-and-R-Adventure` is published under `/J-and-R-Adventure/`. Local development and preview use `/j-and-r-adventure/`. [GitHub Pages publishing instructions](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).
