# RUN world models (P3): clean scene, big bank, three landmarks

The look: night. One BIG white-marble-and-gold bank loaded with green cash, real people each standing on a glowing fear pad, and only three landmarks behind: the Empire State Building, One World Trade Center and Madison Square Garden. Nothing else. Pictures of the target: `screen/assets-src/preview/clean_hero.jpg`, `clean_front.jpg`, `clean_people.jpg`, `clean_wide.jpg`.

Bank, street and landmarks are built in Blender (`assets-src/build_clean.py`, which reuses `build_world.py`). People and cars are Tripo models shrunk by `assets-src/shrink_tripo.py`. No building textures, so everything stays sharp.

| file | what | size |
|---|---|---|
| `bank.glb` | Archil No.1 Bank, 1.5x bigger than before, open gold-grid roof. Nodes: `Bank`, `VaultDoor`, `SignLetters`, `Marquee`, `MarqueeFrame`, `BrakeGate` | 570 KB |
| `landmarks.glb` | three nodes: `Empire`, `WorldTrade`, `Garden`. Emissive windows, no textures | 620 KB |
| `street.glb` | road, pavement, lamps, benches, bus shelter, queue ropes (one mesh) | 195 KB |
| `person_suit/phone/coat/puffer/walk.glb` | 5 people with 1024 px textures | 270-340 KB each |
| `person_phone2/walk2.glb` | 2 people with 512 px textures | 155-160 KB each |
| `car_taxi.glb`, `car_sedan.glb` | cars | 245-260 KB |
| `cash_stack.glb` | instanced cash | 5 KB |
| `world.json` | every position the code needs, already in three.js coords |

Total about 3.6 MB. Plain `useGLTF`, no Draco. `bank.glb`, `street.glb` and `landmarks.glb` share one origin: load all three at 0,0,0.

- **Lighting:** night. Background near `#050814`, one dim blue directional light, warm point lights at `world.json > lamps`, a warm light on the bank steps, a soft white light inside the bank so the cash reads green. Landmarks glow on their own (emissive). Bloom threshold about 1.2, intensity about 0.3. Do not over-bloom: it washes the cash and the marble out.
- **Cash (the star):** instance `cash_stack.glb` at `world.json > vaultInner.cashScale` (2.5). Two places: the vault pile (`vaultInner`, about 1,400 stacks when full, nearly to the roof) and the hall pallets left and right of the vault (`hallCash`). The hall pallets drain first, then the vault pile from the top. Keep the cash material deep green; do not let bloom turn it mint.
- **People:** one `InstancedMesh` per person file (7 files), scale 1, they face +Z. Keep their real colours: do NOT tint the body.
- **Fear pad (each person's own highlight):** see `world.json > fearPad`. Under each person: a bright ring, a thin second ring, a faint filled disc. Around them: a short open cylinder (1.25 m) that fades to nothing at the top, additive, depthWrite off. Above the head: a small diamond that bobs and spins slowly. All in the fear colour (emerald calm, amber worried, crimson queued). The outer ring pulses faster as fear rises. Pass holders: outer ring turns cyan. Judges: floating name tag.
- **Queue:** `world.json > queue`. It runs from the door, across the portico, down four steps, then along the pavement.
- **Marquee:** `bank.message` text at `world.json > marquee`.
- **Brake gate:** `BrakeGate` is exported down (closed). Raise by `gate.openOffsetY` and hide it when `bank.brakeOn` is false.
- **Lights out:** on `bank_failed`, lerp `emissiveIntensity` to 0 on `world.json > materialsToDrive.lightsOut`.
- **Mood (optional):** the material `EmpireCrownGlow` is the lit top of the Empire State Building. Set its emissive to the crowd mood colour.
- **Camera:** `world.json > camera`. `hero` shows the bank with all three landmarks.
