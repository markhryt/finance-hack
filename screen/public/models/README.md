# RUN world models (P3)

Built in Blender by `screen/assets-src/build_world.py` (re-run it to regenerate). Pictures: `screen/assets-src/preview/`.

| file | what | size |
|---|---|---|
| `bank.glb` | First City Bank + glass vault. Nodes: `Bank`, `VaultDoor`, `SignLetters`, `Marquee`, `MarqueeFrame`, `BrakeGate` | 525 KB |
| `street.glb` | road, pavement, lamps, cars, trees, kiosk, skyline with lit windows (one mesh) | 843 KB |
| `person_idle/walk/phone/coat.glb` | 4 people, about 1,400 triangles each, vertex-coloured for tinting | 45 KB each |
| `cash_stack.glb`, `gold_bar.glb` | instanced vault contents | 5 KB |
| `world.json` | every position the code needs, already in three.js coords |

Load `bank.glb` and `street.glb` at 0,0,0 (same origin). No Draco, no textures, so plain `useGLTF` works offline.

- **People:** one `InstancedMesh` per person file, `material.vertexColors = true`, `setColorAt(i, fearColor)`. Clothes take the colour; hair and shoes stay dark. They face +Z.
- **Cash:** instance `cash_stack.glb` inside `world.json > vaultInner`; count follows `bank.cash / bank.startCash`.
- **Marquee:** put the `bank.message` text (canvas texture or drei `<Text>`) at `world.json > marquee`.
- **Brake gate:** `BrakeGate` is exported down (closed). Raise it by `gate.openOffsetY` and hide it when `bank.brakeOn` is false.
- **Lights out:** on `bank_failed`, lerp `emissiveIntensity` to 0 on the materials in `world.json > materialsToDrive.lightsOut`.
- **Look:** keep the scene dark (`#070b14`), add Bloom with threshold about 1; the glow materials are already set above 1.
