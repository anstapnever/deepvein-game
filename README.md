<p align="center">
  <a href="https://deepvein.anstapx.chatgpt.site/"><img width="100%" src="docs/banner.jpg" alt="Deepvein — a miner facing the great amethyst in Crystal Caverns"></a>
</p>

<p align="center">
  <img alt="Built with Codex" src="https://img.shields.io/badge/Built_with-Codex-92d7cc?style=for-the-badge&labelColor=10232d">
  <img alt="Three.js and WebGPU" src="https://img.shields.io/badge/Three.js-WebGPU-9fcae4?style=for-the-badge&labelColor=10232d">
  <img alt="Blender Cycles" src="https://img.shields.io/badge/Blender-Cycles-f1bc79?style=for-the-badge&labelColor=10232d">
  <img alt="Tripo 3D" src="https://img.shields.io/badge/Tripo-3D-d1b0eb?style=for-the-badge&labelColor=10232d">
</p>

<h3 align="center"><a href="https://deepvein.anstapx.chatgpt.site/">Play Deepvein in your browser</a>　·　<a href="PROMPT.md">Read the prompt</a>　·　<a href="docs/history.md">Development log</a></h3>

<p align="center">Single player　◆　Desktop　◆　Keyboard and mouse　◆　Headphones recommended</p>

# Deepvein

Your first shift starts in an open quarry just before sunset. By the time you reach the last shaft, the only daylight you can remember is the colour of the lava.

Deepvein is a third-person mining adventure built with Codex and Three.js. There are **five mines, 40 minerals and five guardians** between the surface and the Heart of the Mountain. Your progress stays in the browser.

> [Play the complete game here.](https://deepvein.anstapx.chatgpt.site/) This repository contains the source, production tools and a selection of in-game captures. A local checkout needs a separate [runtime asset pack](docs/runtime.md).

## Your first shift

Face an ore seam and hold the left mouse button. Carry the ore back to the **Ore Exchange** or check the **Contracts** board before you sell. A delivery can be worth more than a quick sale.

The first lift needs a Heavy Pickaxe, a Canvas Pack, the fare and a victory over the Burrow King. Press **B** to challenge him. Equip the gauntlet with **2** and aim for yourself. If the swarm catches you, keep moving and clear a path before the charge.

| **01 · Sunset Quarry** | **The first descent** |
|:---|:---|
| ![Mining green ore in the open quarry at sunset](docs/quarry.jpg) | ![Lift panel with the equipment and guardian requirements](docs/lift.jpg) |
| Follow the lamps back to the trading posts. | The lift tells you exactly what you still need. |
| **02 · Flooded Mine · −120 m** | **03 · Crystal Caverns · −300 m** |
| ![The pump wheel and flooded galleries](docs/water.jpg) | ![Amethyst rising from a pool in Crystal Caverns](docs/crystal.jpg) |
| Listen for the wheel and watch for Tidemaw’s geysers. | Break the Violet Oracle’s orbiting wards before the stars fall. |
| **04 · Glacial Hollow · −500 m** | **The Pale Colossus** |
| ![A shaft lined with blue ice and frozen cascades](docs/ice.jpg) | ![A player dodges the ice guardian in the arena](docs/guardian.jpg) |
| Ice takes over the old mine workings. | Jump the frost wave, then get clear of the fists. |
| **05 · Lava Tubes · −800 m** | **The Heartkeeper** |
| ![Molten streams cutting through basalt](docs/lava.jpg) | ![The final encounter above the lava](docs/heartkeeper.jpg) |
| Follow the glow down to the last shaft. | Watch the vents underfoot as the fire rings spread. |

## At the controls

![Exploring the quarry with the in-game HUD visible](docs/hud.jpg)

| Action | Input | Action | Input |
| --- | --- | --- | --- |
| Move and sprint | WASD · Shift | Orbit the camera | Mouse |
| Jump repeatedly | Hold Space | Use a station | E |
| Equip pickaxe | 1 | Equip gauntlet | 2 |
| Mine or fire | Hold left mouse | Scan for ore | Q |
| Challenge guardian | B | Field pack | Tab |
| Guide | H | Hide HUD | F1 |
| Pause and settings | Esc | Toggle music | M |

## How long it took

![Milestones from the first commit at 03:04 to the release build at 21:51](docs/timeline.jpg)

The original development history spans **93 commits over roughly 18 hours and 47 minutes** on 15 December 2026. That is elapsed time, including breaks, testing and player feedback. [Selected local commits](docs/history.md) show when each part came together.

| First playable cave | Returning from a guardian fight |
| --- | --- |
| ![Early lighting and movement test in a dark crystal cave](docs/early.jpg) | ![A ring of light marks a guardian victory](docs/victory.jpg) |

The crystal cave came first. Once the miner could swing a pickaxe in it, we built the surface town and worked our way back down. Early players walked straight past the lift. Its sign now says **NEXT LEVEL**, and a blocked purchase tells you which piece of gear or guardian is missing. Another player tried to beat the first guardian with the pickaxe. That became the first arena lesson.

## Who made what

- **anstap** directed the game, picked the miner, played the builds and shaped the revisions with feedback from friends.
- **Codex** wrote the game and its tools, assembled the environments, wired up the animations, mixed the recordings and tested the builds.
- **Tripo** supplied the miner and pickaxe models. **Mixamo** supplied motion clips. [The rigging script](tools/rig.py) puts them on a shared skeleton in Blender.
- **Quixel Megascans** and **Poly Haven** supplied stone and surface detail. The soundscape uses recorded footsteps, impacts, water, machinery and voices, with music arranged from **holizna** loops. See the [asset credits and terms](assets/LICENSES.md).

## How it works

| System | Start here |
| --- | --- |
| Three.js rendering, WebGPU with a WebGL2 fallback, character and camera | [Scene](src/scene.js) · [Title screen](src/start.js) |
| Surface, pump hall, deeper mines and lift | [Quarry](src/quarry.js) · [Pumpworks](src/pumpworks.js) · [Depths](src/depths.js) · [Lift](src/lift.js) |
| Ore, equipment, contracts and saves | [Ores](src/ores.js) · [Progression](src/progression.js) · [Save files](src/saveFiles.js) |
| Free aim, five encounters and the finale | [Arena](src/arena.js) · [Guardian](src/guardian.js) · [Encounter](src/encounter.js) · [Heart](src/heart.js) |
| Guidance, interface and sound | [Guide](src/guide.js) · [HUD](src/hud.js) · [Menus](src/menus.js) · [Audio](src/audio.js) |

Blender Cycles bakes the cave lighting offline. [Mesh packing](tools/pack.mjs) and [KTX2 conversion](tools/basis.mjs) prepare the scenes for the browser. The lift ride gives the renderer time to prepare the next floor.

## Work with the source

Use Node.js 24. These checks run without the art pack.

```sh
npm ci
node --test tools/preferences.test.mjs tools/refund.test.mjs tools/geodes.test.mjs
```

For a playable local build, supply the files listed in the [runtime inventory](docs/runtime.md) under `public/generated/`. With those files in place, run `npm run dev` and open [localhost](http://127.0.0.1:5173/). Run `npm run build` for the static site. Vite can bundle the code even if the runtime files are missing.

To adapt the production pipeline to your own assets, start with [build-assets.ps1](tools/build-assets.ps1). It uses Windows PowerShell, Blender 5.2, Python 3.13, FFmpeg and Node. Set `BLENDER_BIN` and inspect the input conventions in [prepare.py](tools/prepare.py) and [rig.py](tools/rig.py). The original pipeline expects `Diver.glb`, `Pick.glb`, `nordic.glb` and Mixamo FBX clips in `assets/raw/`. The sound and surface scripts fetch additional source files. Replacement characters may need different bone mappings.

## Use the prompt

[**PROMPT.md**](PROMPT.md) condenses the original brief and the changes made during playtesting into one English build prompt. The game took multiple iterations. The prompt lets you start your own version with the lessons from those iterations.

---

Original code and scripts are covered by the [MIT license](LICENSE). The license excludes game art, captures, audio and third-party assets. Original models, motion clips and generated game packs are omitted.
