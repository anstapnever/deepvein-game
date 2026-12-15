# Deepvein — реестр внешних ассетов

| Ассет | Источник | Лицензия и условия | Файлы в проекте |
|---|---|---|---|
| Nordic Beach Rock Formation | [Quixel Megascans](https://www.fab.com/listings/3e207240-a1ac-4c50-8c16-89d8c8f1aa49) | [Fab EULA](https://www.fab.com/eula), не распространять исходник отдельно | assets/raw/nordic.glb, Medium |
| Rose, Moth, Diver и временный шахтёр | [Tripo Studio](https://studio.tripo3d.ai/), Nano Banana Pro, шахтёр H3.5 | По условиям аккаунта Tripo, права на отдельную публикацию перепроверить перед релизом | assets/concepts/, временная модель остаётся в Studio |
| Rocky Terrain 02 | [Poly Haven](https://polyhaven.com/a/rocky_terrain_02) | CC0 | rocky_terrain_02, floor |
| Rock Face 03 | [Poly Haven](https://polyhaven.com/a/rock_face_03) | CC0 | rock_face_03, vault |
| Rock Boulder Dry | [Poly Haven](https://polyhaven.com/a/rock_boulder_dry) | CC0 | rock_boulder_dry, stones |
| Rocks Falling.wav | [426318](https://freesound.org/people/MTJohnson/sounds/426318/) | Freesound CC0, audio preview | assets/raw/audio/426318.mp3 |
| Footsteps_Boots_Gritty_Ground_(Gravel).wav | [530589](https://freesound.org/people/Nox_Sound/sounds/530589/) | Freesound CC0, audio preview | assets/raw/audio/530589.mp3 |
| puddle footsteps.wav | [531566](https://freesound.org/people/patchytherat/sounds/531566/) | Freesound CC0, audio preview | assets/raw/audio/531566.mp3 |
| Walking through puddle | [553238](https://freesound.org/people/NachtmahrTV/sounds/553238/) | Freesound CC0, audio preview | assets/raw/audio/553238.mp3 |
| metal hammer clink.wav | [566041](https://freesound.org/people/Pagey1969/sounds/566041/) | Freesound CC0, audio preview | assets/raw/audio/566041.mp3 |
| FX SaSc Heavy Impact Stone Glass Tiles Jump Walk Footstep.wav | [583064](https://freesound.org/people/Profispiesser/sounds/583064/) | Freesound CC0, audio preview | assets/raw/audio/583064.mp3 |
| stone_rock_mono_falling.wav | [668606](https://freesound.org/people/EricsSoundschmiede/sounds/668606/) | Freesound CC0, audio preview | assets/raw/audio/668606.mp3 |
| Footsteps stone + sneaker | [677069](https://freesound.org/people/xkeril/sounds/677069/) | Freesound CC0, audio preview | assets/raw/audio/677069.mp3 |
| SFX ROCKImpt_INT_Crystals Falling On Tile_Group 29_OWSFX | [708654](https://freesound.org/people/Karla_Bezuidenhout/sounds/708654/) | Freesound CC0, audio preview | assets/raw/audio/708654.mp3 |
| Idle, Walking, Running, Jump, Standing Melee Attack Downward | [Mixamo](https://www.mixamo.com/) | Adobe Mixamo, только как часть игры, исходники вне Git | assets/raw/*.fbx |
| Правки Rose | [Tripo](https://studio.tripo3d.ai/) | Nano Banana и Nano Banana Pro, условия аккаунта | assets/concepts/ |
| Diver и кирка | [Tripo Studio](https://studio.tripo3d.ai/) H3.5 | По условиям аккаунта, сырьё исключено из репозитория | assets/raw/Diver.glb, assets/raw/Pick.glb |
| DeepWater, iut_Paris8 | [345346](https://freesound.org/people/iut_Paris8/sounds/345346/) | Freesound CC0 | cave, response |
| Steady Wind, craigsmith | [438867](https://freesound.org/people/craigsmith/sounds/438867/) | Freesound CC0 | air |
| Brook or Stream, craigsmith | [438829](https://freesound.org/people/craigsmith/sounds/438829/) | Freesound CC0 | flow |
| Drip 003, jamesabels | [166950](https://freesound.org/people/jamesabels/sounds/166950/) | Freesound CC0 | drip |
| Shards shaken in glass terrarium, Anthousai | [447678](https://freesound.org/people/Anthousai/sounds/447678/) | Freesound CC0 | break |
| Thick glass hits, escobarrb26 | [538531](https://freesound.org/people/escobarrb26/sounds/538531/) | Freesound CC0 | glass |

Последние шесть записей получены через [открытую коллекцию Freesound LAION](https://huggingface.co/datasets/benjamin-paine/freesound-laion-640k). Выбраны записи license=0 с attribution_required=0. Файл response — затухание после всплеска из DeepWater, приближение импульсного отклика.

## New locomotion

[Adobe Mixamo](https://www.mixamo.com/) · Unarmed Walk Forward and Two Cycle Sprint, in place, 60 Hz, FBX without skin. Male Weighted Run was downloaded as an alternate take. Raw animations remain outside Git. Only integrated character motion is used in the game.

## Грузовая клеть

Оригинальные записи с Freesound, полученные через архив Freesound LAION. Для обоих файлов проверены CC0 и разрешение коммерческого использования по метаданным. Использованы короткие фрагменты.

- [elevator door open 7b, Yoyodaman234](https://freesound.org/people/Yoyodaman234/sounds/341191/) — 341191, gate.
- [Lift, gabriela_quintero](https://freesound.org/people/gabriela_quintero/sounds/586008/) — 586008, arrival.
- Для шума в стволе, лязга и водосброса использованы уже перечисленные записи ветра, металла и ручья.

## Музыка Deepvein

Две игровые аранжировки собраны в tools/score.py из записей holizna, Freesound, [CC0](https://creativecommons.org/publicdomain/zero/1.0/). Редактирование, сведение, фильтрация и кодирование в MP3. Для воспроизведения достаточно локальных файлов.

- Daylight — [Lofi Piano Loop Cmaj 70 BPM](https://freesound.org/people/holizna/sounds/629173/), [Lofi Loop Cmaj 70 BPM](https://freesound.org/people/holizna/sounds/629158/), [Lofi Drum Loop 70 BPM](https://freesound.org/people/holizna/sounds/629140/).
- Undertow — [Dusty Lofi Melody Loop 75 BPM](https://freesound.org/people/holizna/sounds/629153/), [Chill Lofi Vibes Loop 75 BPM](https://freesound.org/people/holizna/sounds/629146/).


- [Jackhammer drill into concrete, TRP](https://freesound.org/people/TRP/sounds/574091/) — Freesound CC0. Пять фрагментов мотора в tools/mechanism.py.
- [Fireplace Burning Crackle, EminYILDIRIM](https://freesound.org/people/EminYILDIRIM/sounds/595247/) — Freesound CC0. Треск у лавовых русел.
- Ещё три аранжировки holizna, Freesound CC0, с ритмом из той же записи ударных 629140. Facets — [Lofi Piano Loop With Vibes](https://freesound.org/people/holizna/sounds/629172/), Frostline — [Spacey Lofi Melody Loop](https://freesound.org/people/holizna/sounds/629157/), Afterglow — [Chill Lofi Epiano Loop](https://freesound.org/people/holizna/sounds/629170/).

- [Male Grunts, Kodack](https://freesound.org/people/Kodack/sounds/256603/) — Freesound CC0. Три фрагмента голосовой реакции шахтёра на урон, pain0–2. Нарезка в tools/reactions.py.

## Ore exchange
Ilya Shevelev (ilyaShevelev), Freesound, CC0. Recordings of coins passing between hands.
- [handful-of-coins-008](https://freesound.org/people/ilyaShevelev/sounds/847351/) → coins0.mp3
- [handful-of-coins-007](https://freesound.org/people/ilyaShevelev/sounds/847350/) → coins1.mp3
