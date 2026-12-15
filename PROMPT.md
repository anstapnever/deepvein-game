# Build Deepvein

This is a consolidated production prompt based on the original brief and subsequent playtests. It describes the intended final experience. Start with the section below.

---

Build a playable third-person mining adventure called **Deepvein** for desktop browsers. You start with a pickaxe in an open quarry at sunset and descend 800 metres into a living mountain. A player should come for the first view, stay to upgrade their gear and finish because they want to see what lies beneath the last guardian.

## Make the first cave work

Use Vite, JavaScript and Three.js with WebGPURenderer, TSL and a WebGL2 fallback. Keep gameplay state separate from scene objects. Author the heavier geometry and bake indirect light offline in Blender Cycles. Prepare glTF with Meshopt and compressed KTX2 textures for delivery. Use legally sourced rock scans and physically based surface maps. Record attribution and permitted usage for each external asset. Keep restricted raw files out of Git.

Start with a vertical slice of the third mine. Frame a human figure against an immense amethyst formation. Give it a wet edge, warm practical lamps, a vein of violet light inside the stone and a distant ledge half lost in mist. Put a small mineable seam close to the player. Make movement, footsteps, mining, sound and camera orbit work before expanding the world. Capture the scene at 1080p. Look for repeated silhouettes, seams in the floor, flat light and particles crossing the lens. Fix them in the game and capture it again.

## Make every floor a place you can recognise

Give each mine a landmark visible from the lift, a clear working area, a route between the stations, a deeper background and a distinct sound. Use light sources that belong there. Keep the hero readable at every camera angle. Give each floor eight different minerals with their own colour, rarity, value and hardness.

| Level | Depth | Art direction | Guardian |
| --- | --- | --- | --- |
| 01 · Sunset Quarry | Surface | Layered rock walls, a timber headframe, market lights and suspended dust in the last sun | The Burrow King sends out a brood, then charges across the arena |
| 02 · Flooded Mine | 120 m | A waterwheel, turquoise channels, old pump galleries and warm pools of lamp light | Tidemaw calls up geysers and closes in with its claws |
| 03 · Crystal Caverns | 300 m | A cathedral of amethyst, violet reflections on wet rock and isolated work platforms | The Violet Oracle circles behind breakable wards and rains stars |
| 04 · Glacial Hollow | 500 m | High blue ice, frozen cascades, broken ice shelves and drifting frost | The Pale Colossus slams its fists and sends a frost wave underfoot |
| 05 · Lava Tubes | 800 m | Black basalt, molten rivers, furnace light and sparks rising through the shaft | The Heartkeeper opens vents and sends out rings of fire |

Build the town around four obvious stops on every floor. Label them Ore Exchange, Outfitter, Contracts and Next Level. Keep the shaft number on the lift sign. Put a faint interaction ring at each entrance. Approach every counter from both sides to check clearance. Keep decorative rocks away from doors.

## Give the miner a recognisable silhouette

Make the protagonist an experienced older miner with a teal lamp helmet, an orange scarf, worn canvas coveralls, leather straps and a vintage pressure gauge on the chest. Light the face and preserve the texture of the suit. Use a rigged character, a natural walking stride, a distinct sprint, idle, jump and full mining swing. Attach the pick to the hand bone. Synchronise the contact frame with a chip of stone, an impact sample and a small response in the vein.

The camera orbits freely through 360 degrees. Rotating the view while standing still leaves the miner facing the same direction. A player facing ore can keep mining while looking around. Use camera collision and damp abrupt motion. Give the headlamp a feathered edge. Check water reflections while turning rapidly and exclude transparent volumes from motion vectors.

## Build a loop that teaches itself

- In the first minute, guide the player from one highlighted seam to the exchange, then to the outfitter, contracts and the lift. Use a few fading ground arrows and one short instruction at a time. Finish the guide with a small independent task on floor two.
- Hold the left mouse button to mine. Let spent veins recover after a visible pause. If the tool is too weak, say which upgrade is needed and play a short dull impact. Make a sale feel immediate with a coin sound and the amount earned.
- Provide four upgrade lines. Pickaxes improve mining, packs hold more ore, crystal gauntlets change firing speed and damage, and armour improves protection. Selling equipment refunds only the last tier at its paid price. Protect ore when a pack would become too small.
- Keep the next goal visible. To descend, require the current floor’s pickaxe and pack upgrades, a guardian victory and the fare. Clicking a blocked destination shows the exact missing requirements in the lift panel with a brief sound. Confirm travel before charging. Opened floors remain accessible. Keep equipment, ore, contracts and progress through every ride.
- Save locally, validate loaded data and support deliberate reset with confirmation. Keep a compact guide, field pack, settings and accessible fullscreen controls in the main and pause menus. Escape closes the top panel once. Release pointer capture when focus is lost.

## Let the player earn each descent

Place every encounter in a large arena with room to run sideways and jump. Use free movement, manual aim and a small reticle. Put the pickaxe in slot 1 and the gauntlet in slot 2. Teach slot 2 on the first visit. Give the gauntlet a rapid stream of narrow visible tracers, restrained flashes and clear hit feedback. Keep the hand ahead of the torso even when the camera faces the miner. Set per-hit damage so players see the guardian’s different moves.

Telegraph hazards through shapes, sound and a brief wind-up. Give each guardian a unique silhouette and rhythm. Make the player’s health easy to see and pair damage with a short recorded vocal reaction. Cover entry with an animated loading cue. On victory, show the guardian’s name, send a ring of light across the arena and dissolve smoothly back to the mine. Let the final win reveal the Heart of the Mountain.

## Sound and interface

Use real recordings for footsteps, gravel, stone, dripping water, wood, coins and machinery. Layer several variations and avoid immediate repeats. Vary room response and distance with the mine. Give the music space for a quiet melodic loop and a stronger pulse during encounters. Provide independent sound and music controls.

All player text is in English. Use a charcoal, brass and warm ivory interface with restrained typography, small engraved icons and plenty of open space around the miner. Show money and capacity, one current objective and the two equipment slots. Use a moving depth indicator during the lift ride, even while the next level is loading.

Use WASD to move, Shift to sprint, hold Space for repeated jumps, mouse to look, left click to use the equipped item, E to interact, Q to scan, B to challenge a guardian, Tab for the pack, H for help, F1 for a clean frame, M for music and Escape for pause.

## Ship a browser game

Aim for stable 60 fps at 1080p on a midrange desktop GPU. Separate initial menu loading from scene loading. Warm materials before arrival, reuse geometry, batch repeating props, stream distant detail and dispose of old resources. Measure frame times while entering water, boarding the lift and arriving in the arena. Check a fresh profile and a returning save. Test keyboard focus, fullscreen exit and both renderer paths.

Deliver the source, asset inventory, reproducible build instructions, screenshots from real gameplay and a short capture with the game audio. Report what was measured and which hardware was used. Keep a local development log. Leave publication to the owner.
