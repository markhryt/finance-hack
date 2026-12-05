# RUN world models (P3): hologram war table

The look is **concept 06**: a hologram city projected on a dark war-room table, with a solid gold bank in the middle and glowing human figures. Target picture: `screen/assets-src/concept-06.jpg`. What the models look like today: `screen/assets-src/preview/holo_wide.jpg`, `holo_front.jpg`, `holo_close.jpg`.

Built in Blender by `screen/assets-src/build_holo.py` (it reuses the bank from `build_world.py`).

| file | what | size |
|---|---|---|
| `bank.glb` | gold First City Bank with a glass roof (you see the vault and cash from above). Nodes: `Bank`, `BankLines`, `VaultDoor`, `SignLetters`, `Marquee`, `MarqueeFrame`, `BrakeGate` | 541 KB |
| `city.glb` | table, cyan grid, wire towers, road, lamps, trees, queue ropes (`City`), plus the floating `NewsCard` + `NewsCardFrame` | 943 KB |
| `human_suit/phone/coat/puffer.glb` | 4 standing people, 2,200 triangles each, no texture | 63 KB each |
| `human_walk/walk2.glb` | 2 walking people (mid-stride pose) | 62 KB each |
| `cash_stack.glb` | instanced vault contents | 5 KB |
| `world.json` | every position the code needs, already in three.js coords |

Load `bank.glb` and `city.glb` at 0,0,0 (same origin). No Draco and no textures, so plain `useGLTF` works offline.

- **Scene:** background and fog near `#05080f`, almost no lights; the glow comes from emissive materials. Add Bloom (threshold about 0.9, intensity about 0.6). Do not over-bloom: the first render washed out to pastel.
- **People:** one `InstancedMesh` per human file (6 files), scale 1.5, they face +Z. White `MeshStandardMaterial` + `setColorAt(i, fearColor)`: emerald `#00d961` calm, amber `#ff8500` worried, crimson `#ff121a` queued. Make the colour glow with the 3-line `onBeforeCompile` patch in `world.json > person.tint`. Standing files for the queue and idle crowd; the two walk files for people moving (slide them along the pavement, bob 3 cm). Pass holders get a thin cyan ring at the feet. Judges get a floating name tag.
- **Cash:** instance `cash_stack.glb` inside `world.json > vaultInner`; count follows `bank.cash / bank.startCash`.
- **News card:** show the fake headline on `NewsCard` (`world.json > newsCard`). On the `trace` event draw thin red lines from the card down to every queued pawn (see `holo_wide.jpg`).
- **Marquee:** `bank.message` text at `world.json > marquee`.
- **Brake gate:** `BrakeGate` is exported down (closed). Raise by `gate.openOffsetY` and hide it when `bank.brakeOn` is false.
- **Lights out:** on `bank_failed`, lerp `emissiveIntensity` to 0 on `world.json > materialsToDrive.lightsOut`: the gold bank goes dark while the cyan city stays lit.
- **Camera:** `world.json > camera`. Look down at the table from about 30 degrees, slow orbit.
