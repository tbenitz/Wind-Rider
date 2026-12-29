# Wind Rider — Land Sailing

A single-player 3D racing game for Chrome. The vehicle, terrain, wind, weather, sound and opponents run in the browser. The project includes its browser dependencies and uses relative paths.

## Launch

Serve the root of `main` from GitHub Pages. The entry point is `index.html`. Players need a WebGL 2 capable browser with graphics acceleration enabled. No package manager, build step or account is required. Use a hosted URL because browser module and worker security policies can block opening the source with a local file URL.

## Your first run

Choose **Quick Race** to take the Breeze onto Infinite Salt Flats. With Casual handling, the sail fills when the countdown ends. Tap **A** and **D** to aim between each pair of lime pennants. Hold **Shift** to optimize the trim or **Ctrl** to reduce sail exposure if a wheel starts to lift. Use **M** to plan your approach and **R** to return to your last cleared gate.

Yellow shows true wind traveling across the ground. Blue shows the wind relative to your rig. Sailing across the wind lets a land yacht travel faster than the wind itself. If you face directly upwind, steer to one side, build speed and turn back across the wind to make progress. The optimal trim readout changes as your speed changes.

| Default input | Action |
| --- | --- |
| A / D | Steer |
| W | Trim assistance in Casual and Arcade, with optional walking-speed help |
| S / Space | Brake / emergency brake |
| Q / E | Adjust boom angle and switch to manual |
| Shift / Ctrl | Optimize trim / reef |
| Up / Down | Tighten / loosen sail |
| Z / X | Lean left / right |
| V | Toggle automatic trim |
| F / R | Recover in place / return to last gate |
| M / T | Wind map / telemetry |
| C | Cycle chase, cockpit, wheel, mast, side, drone and orbit views |
| Esc | Pause or resume |

Change key assignments in **Settings → Controls**. A standard gamepad uses the left stick for steering, right stick for manual sail trim, triggers for assist and braking, bumpers for leaning, A for trim optimization, B for reefing, X for recovery, Y for camera and Start to pause. In orbit view and the garage, drag to rotate and scroll to zoom.

## Events and tuning

- **Grand Prix**, **Ice Championship** and **Capture the Wind** put four rivals on the course with you. Ice standings carry through three heats. A race ends at your finish, with unfinished racers ranked by gate progress and distance.
- **Maximum Velocity** measures the best rolling five-second speed on salt or ice. **Wind Maze**, **Slalom**, **Storm Challenge** and **Cargo Sailing** use ordered checkpoints and different course constraints.
- **Stunt Trials** scores time on two wheels, slides, fast traversals and landings. **Expedition** connects three 2 km legs with equipment stops. **Free Sail** streams one region continuously.
- **Sandbox** grants all parts. Adjust the atmosphere, surfaces, weather, mass and physical coefficients. Click the course chart to add up to 20 custom checkpoints. The active route, seed, and five most recent tuning presets are stored locally.
- **Proving Ground** compares two rigs over 30 seconds with automatic trim, fixed steering, and a shared wind history. The base wind direction is measured clockwise from north and points downwind.
- Gain a level every 100 XP. Distance, event finishes and first place award XP. Sandbox and proving runs are excluded from career records.

## Storage and replay

IndexedDB holds the profile, equipment, records, key bindings, settings, series standings and replay metadata. The latest replay stores about 18 state samples per second for up to roughly 11 minutes in the origin-private file system, with an IndexedDB fallback. A new saved replay replaces the previous one. Records and replays stay on this browser and origin. Clearing site data removes them.

End a run from the pause menu to save it early. The replay has scrubbing, frame stepping, slow motion, camera cycling, wind arrows, a route and a speed graph. The photo button saves a PNG. Browsers with WebM MediaRecorder support can capture the replay as silent video. Captures use the 3D canvas and exclude the controls and optional finishing pass.

## Implementation and limits

- The simulator in `src/sim.js` integrates vehicle motion at 90 Hz. Apparent wind, angle of attack, sail polar curves and dynamic pressure determine force. The tire model caps lateral impulse using available traction. Terrain, gravity, braking, suspension travel, load transfer and roll torque affect handling. Rivals use the same integrator. The optional low-speed assist is off in Realistic and Expert.
- This is a game-scale approximation. Sail flex is driven by load and luff, contact shapes are simplified, and the wind field uses procedural terrain and wake effects. Shallow water applies resistance and spray. It does not simulate deep-water navigation.
- The renderer uses Three.js and WebGL 2 with a synthetic HDR probe, streamed terrain, a worker-generated panoramic mountainscape, instanced scenery, procedural materials and limited-range shadows. High and Ultra can add WebGPU bloom, edge smoothing and speed blur on compatible hardware. Low and Medium bypass this pass. Start with **Medium** and adaptive resolution. For slower graphics, select **Low**, reduce wind detail, and turn off moving vegetation.
- The physics regression tests in `tests/physics.mjs` are optional development checks. Run `node --test tests/physics.mjs` with a recent Node release. Playing the game does not require Node.
- Original vehicle meshes and rig animations are generated in `src/vehicle.js`. The timing mast uses a [BOB](https://github.com/Bndrwe/bob) source model in `assets/pylon.pipe` and the exported geometry in `assets/pylon.js`. Three.js r180 and the Anton, Barlow and Barlow Condensed fonts are bundled with their license files under `vendor` and `fonts`.

