# RUN world models (P3): real night city

The look: a real-looking city at night. Warm stone bank with a glass vault in the middle, real textured buildings behind it, real people in coloured clothes, taxis. Pictures of the target: `screen/assets-src/preview/real_wide.jpg`, `real_far.jpg`, `real_front.jpg`, `real_people.jpg`.

Bank and street are built in Blender (`assets-src/build_real.py`, which reuses `build_world.py`). Buildings, people and cars are Tripo models shrunk by `assets-src/shrink_tripo.py`.

| file | what | size |
|---|---|---|
| `bank.glb` | First City Bank + glass vault. Nodes: `Bank`, `VaultDoor`, `SignLetters`, `Marquee`, `MarqueeFrame`, `BrakeGate` | 525 KB |
| `street.glb` | road, pavement, lamps, benches, kiosk, bus shelter, queue ropes (one mesh) | 196 KB |
| `bld_brick/glass/deco/diner/hotel/shops.glb` | 6 real buildings with lit windows, reused in 19 places | 450-560 KB each |
| `person_suit/phone/phone2/coat/puffer.glb` | 5 standing people, 3,000 triangles, 512 px texture | 150-170 KB each |
| `person_walk/walk2.glb` | 2 walking people (fixed mid-stride pose) | 150 KB each |
| `car_taxi.glb`, `car_sedan.glb` | cars | 240-250 KB |
| `cash_stack.glb` | instanced vault contents | 5 KB |
| `world.json` | every position the code needs, already in three.js coords |

Total about 5.3 MB. Plain `useGLTF`, no Draco. Everything shares one origin.

- **Place the city from `world.json`:** for each entry in `buildings`, `cars`, `trees`: clone the glb scene, `position = pos`, `rotation.y = rotY`, `scale = scale`. Buildings and cars carry an emissive map, so their windows and lamps glow at night with no lights.
- **Lighting:** night. Background near `#070b14`, one dim blue directional light, warm point lights at `world.json > lamps`, a warm light on the bank steps. Bloom threshold about 1.1, intensity about 0.4. Do not over-bloom.
- **People:** one `InstancedMesh` per person file (7 files), scale 1, they face +Z. Keep their real colours: do NOT tint the body. Fear = a glowing ring on the ground under each person (inner 0.34, outer 0.46; emerald calm, amber worried, crimson queued) plus a small glow of the same colour above the head. Pass holders get a second thin cyan ring. Judges get a floating name tag. Use the standing files for the queue and idle crowd, the walk files for people moving (slide them along the pavement, small bob).
- **Cash:** instance `cash_stack.glb` inside `world.json > vaultInner`; count follows `bank.cash / bank.startCash`.
- **Marquee:** `bank.message` text at `world.json > marquee`.
- **Brake gate:** `BrakeGate` is exported down (closed). Raise by `gate.openOffsetY` and hide it when `bank.brakeOn` is false.
- **Lights out:** on `bank_failed`, lerp `emissiveIntensity` to 0 on `world.json > materialsToDrive.lightsOut`, and dim the building emissive to about 0.15.
- **Camera:** `world.json > camera`.
