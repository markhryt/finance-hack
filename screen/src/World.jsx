// The RUN world as a light web scene. Everything repeated (cash, people, fear pads) is instanced,
// there are no shadows, and the pixel ratio is capped, so it stays smooth on a laptop.
// URL switches: ?bloom=0 turns glow off, ?stats=1 shows the frame rate, ?orbit=1 slowly circles the bank.
import React, { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, Stats, useGLTF } from '@react-three/drei'
import { Bloom, EffectComposer, ToneMapping } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { connect, getLive, useLive } from './live.js'
import Hud from './Hud.jsx'

const Q = new URLSearchParams(location.search)
const M = import.meta.env.BASE_URL + 'models/'   // '/screen/models/' when the server serves the built screen
const PEOPLE_COUNT = 96
const FEAR = [new THREE.Color('#00d964'), new THREE.Color('#ff8a00'), new THREE.Color('#ff1a2e')]
const GOLD = new THREE.Color('#ffc933')   // Customers' own Depositors (isJudge): gold ring plus name tag
const GATE_HALF = 0.5                     // brake on: the gate drops half way, so people still walk under it

function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// every mesh of a loaded model, with its placement baked in, ready to instance
function parts(scene) {
  scene.updateMatrixWorld(true)
  const out = []
  scene.traverse((o) => {
    if (o.isMesh) out.push({ geometry: o.geometry.clone().applyMatrix4(o.matrixWorld), material: o.material })
  })
  return out
}

function Static({ file, hide = [] }) {
  const { scene } = useGLTF(M + file)
  useLayoutEffect(() => {
    scene.traverse((o) => {
      if (hide.includes(o.name)) o.visible = false
      if (o.isMesh && o.material.emissiveIntensity > 2.2) o.material.emissiveIntensity = 2.2   // Blender glow values are too hot for the web
      o.updateMatrix()
      o.matrixAutoUpdate = false
    })
  }, [scene])
  return <primitive object={scene} />
}

function Cars({ cars }) {
  const taxi = useGLTF(M + 'car_taxi.glb').scene
  const sedan = useGLTF(M + 'car_sedan.glb').scene
  const list = useMemo(() => cars.map((c) => ({ ...c, obj: (c.file.includes('taxi') ? taxi : sedan).clone() })), [cars, taxi, sedan])
  return list.map((c, i) => <primitive key={i} object={c.obj} position={c.pos} rotation-y={c.rotY} scale={c.scale} />)
}

// ---- cash: the vault pile plus pallets on the hall floor. Draining just lowers the instance count.
function cashLayout(world) {
  const S = world.vaultInner.cashScale, H = 0.14 * S
  const r = rng(7), m = new THREE.Matrix4(), list = []
  const a = world.vaultInner.min, b = world.vaultInner.max
  const x0 = Math.min(a[0], b[0]) + 0.8, x1 = Math.max(a[0], b[0]) - 0.8
  const z0 = Math.min(a[2], b[2]) + 0.45, z1 = Math.max(a[2], b[2]) - 0.45
  const y0 = Math.min(a[1], b[1]), y1 = Math.max(a[1], b[1])
  const nx = 6, nz = 10, vault = []
  for (let ix = 0; ix < nx; ix++)
    for (let iz = 0; iz < nz; iz++) {
      const hill = 1 - (0.3 * Math.abs(ix - (nx - 1) / 2)) / ((nx - 1) / 2) - (0.12 * (nz - 1 - iz)) / nz
      const top = Math.floor(((y1 - y0) / H) * Math.min(1, hill + (r() - 0.5) * 0.1))
      for (let iy = 0; iy < top; iy++)
        vault.push([x0 + (ix * (x1 - x0)) / (nx - 1) + (r() - 0.5) * 0.08, y0 + iy * H, z0 + (iz * (z1 - z0)) / (nz - 1)])
    }
  vault.sort((p, q) => p[1] - q[1])
  const hall = []
  for (const area of world.hallCash.areas) {
    const ax0 = Math.min(area.min[0], area.max[0]), ax1 = Math.max(area.min[0], area.max[0])
    const az0 = Math.min(area.min[2], area.max[2]), az1 = Math.max(area.min[2], area.max[2])
    for (let px = 0; px < 3; px++)
      for (let pz = 0; pz < 4; pz++) {
        const cx = ax0 + ((ax1 - ax0) * (px + 0.5)) / 3, cz = az0 + ((az1 - az0) * (pz + 0.5)) / 4
        const top = 5 + Math.floor(r() * 6)
        for (let iy = 0; iy < top; iy++) for (const k of [-0.4, 0.4]) hall.push([cx, area.min[1] + iy * H, cz + k])
      }
  }
  hall.sort((p, q) => p[1] - q[1])
  for (const p of [...vault, ...hall]) list.push(m.clone().makeScale(S, S, S).setPosition(p[0], p[1], p[2]))
  return list
}

function Cash({ world, amount }) {
  const { scene } = useGLTF(M + world.files.cash)
  const meshes = useMemo(() => parts(scene), [scene])
  const layout = useMemo(() => cashLayout(world), [world])
  const refs = useRef([])
  useLayoutEffect(() => {
    refs.current.forEach((im) => {
      layout.forEach((mat, i) => im.setMatrixAt(i, mat))
      im.instanceMatrix.needsUpdate = true
    })
  }, [layout, meshes])
  useFrame(() => {
    const n = Math.round(layout.length * amount.current)
    refs.current.forEach((im) => (im.count = n))
  })
  return meshes.map((p, i) => (
    <instancedMesh key={i} ref={(el) => (refs.current[i] = el)} args={[p.geometry, p.material, layout.length]} frustumCulled={false} />
  ))
}

// ---- people and their fear pads
function pathPoint(path, d) {
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i], b = path[i + 1]
    const len = Math.hypot(b[0] - a[0], b[2] - a[2])
    if (d <= len || i === path.length - 2) {
      const t = Math.min(1, d / len)
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, Math.atan2(a[0] - b[0], a[2] - b[2])]
    }
    d -= len
  }
}

function beamAlpha() {
  const c = document.createElement('canvas')
  c.width = 4; c.height = 64
  const g = c.getContext('2d'), grad = g.createLinearGradient(0, 64, 0, 0)
  grad.addColorStop(0, '#b0b0b0'); grad.addColorStop(0.3, '#303030'); grad.addColorStop(1, '#000000')
  g.fillStyle = grad; g.fillRect(0, 0, 4, 64)
  return new THREE.CanvasTexture(c)
}

// A name tag as a camera-facing sprite: dark pill, gold border and text. Drawn on a canvas, so no font download.
function nameTexture(name) {
  name = typeof name === 'string' ? name : ''
  const text = name.length > 22 ? name.slice(0, 21) + '…' : name
  const font = 'bold 54px system-ui, sans-serif', h = 96, pad = 36
  const c = document.createElement('canvas'), g = c.getContext('2d')
  g.font = font
  c.width = Math.ceil(g.measureText(text).width) + pad * 2; c.height = h
  g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'
  g.beginPath()
  if (g.roundRect) g.roundRect(4, 4, c.width - 8, h - 8, 28); else g.rect(4, 4, c.width - 8, h - 8)
  g.fillStyle = 'rgba(8, 10, 24, 0.82)'; g.fill()
  g.lineWidth = 6; g.strokeStyle = '#ffc933'; g.stroke()
  g.fillStyle = '#ffe9a8'; g.fillText(text, c.width / 2, h / 2 + 3)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

const JudgeTag = React.memo(function JudgeTag({ name, f, y }) {
  const tex = useMemo(() => nameTexture(name), [name])
  useLayoutEffect(() => () => tex.dispose(), [tex])
  const sprite = useRef()
  const height = 1.5, width = (height * tex.image.width) / tex.image.height
  useFrame(() => {
    sprite.current.position.set(f.pos[0], f.pos[1] + y, f.pos[2])
    sprite.current.visible = f.show > 0.5
  })
  return (
    <sprite ref={sprite} scale={[width, height, 1]} renderOrder={10}>
      <spriteMaterial map={tex} transparent depthTest={false} depthWrite={false} toneMapped={false} fog={false} />
    </sprite>
  )
})

// One gold name tag per Customer Depositor on the server (index i is figure i, as in Crowd).
function JudgeTags({ folk, y }) {
  const lv = useLive()
  const deps = lv.connected && lv.world ? lv.world.depositors ?? [] : []
  return deps.slice(0, folk.length).map((d, i) => (d.isJudge && d.status !== 'gone' ? <JudgeTag key={d.id} name={d.name} f={folk[i]} y={y} /> : null))
}

function Crowd({ world, panic, amount }) {
  const models = world.files.people.map((f) => useGLTF(M + f).scene)
  const meshes = useMemo(() => models.map((s) => parts(s)[0]), models)
  const pad = world.fearPad
  const geo = useMemo(() => {
    const ring = mergeGeometries([new THREE.RingGeometry(pad.ring.inner, pad.ring.outer, 40), new THREE.RingGeometry(pad.outerRing.inner, pad.outerRing.outer, 40)])
    ring.rotateX(-Math.PI / 2)
    const disc = new THREE.CircleGeometry(pad.disc.radius, 32).rotateX(-Math.PI / 2)
    const beam = new THREE.CylinderGeometry(pad.beam.radius, pad.beam.radius, pad.beam.height, 24, 1, true).translate(0, pad.beam.height / 2, 0)
    const dia = new THREE.OctahedronGeometry(pad.marker.halfWidth).scale(1, pad.marker.halfHeight / pad.marker.halfWidth, 1)
    const gold = new THREE.RingGeometry(pad.outerRing.outer + 0.1, pad.outerRing.outer + 0.34, 48).rotateX(-Math.PI / 2)
    return { ring, disc, beam, dia, gold }
  }, [pad])
  const mats = useMemo(() => ({
    solid: new THREE.MeshBasicMaterial({ toneMapped: false }),
    disc: new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false }),
    beam: new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true, opacity: 0.55, alphaMap: beamAlpha(), blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
    gold: new THREE.MeshBasicMaterial({ color: GOLD, toneMapped: false, side: THREE.DoubleSide }),
  }), [])

  const folk = useMemo(() => {
    const r = rng(42), out = []
    for (let i = 0; i < PEOPLE_COUNT; i++) {
      const ar = world.crowdAreas[i % 3 === 0 ? 2 : i % 2]
      const x = ar.min[0] + r() * (ar.max[0] - ar.min[0]), z = ar.min[2] + r() * (ar.max[2] - ar.min[2])
      out.push({ model: i % meshes.length, home: [x, 0.2, z], homeRot: r() * 6.28, nerve: 0.08 + r() * 0.9, pos: [x, 0.2, z], rot: 0, fear: 0, slot: -1, show: 1 })
    }
    const order = [...out].sort((a, b) => a.nerve - b.nerve)
    order.forEach((p, k) => (p.rank = k))
    return out
  }, [world, meshes.length])
  const perModel = useMemo(() => meshes.map((_, m) => folk.filter((p) => p.model === m)), [folk, meshes])

  const bodies = useRef([]), ring = useRef(), disc = useRef(), beam = useRef(), dia = useRef(), gold = useRef()
  const o = useMemo(() => new THREE.Object3D(), []), col = useMemo(() => new THREE.Color(), [])
  useFrame((state, dt) => {
    const p = panic.current, t = state.clock.elapsedTime, step = Math.min(dt, 0.05)
    // With a server: one figure per depositor, driven by its real fear and status. Without: the slider.
    const lv = getLive(), deps = lv.connected && lv.world ? lv.world.depositors ?? [] : null
    let queued = 0
    folk.forEach((f, i) => {
      let target, inQueue, rank = f.rank, show = 1
      if (deps) {
        const d = deps[i]
        if (!d || d.status === 'gone') { show = 0; target = d ? 1 : 0; inQueue = false }
        else { inQueue = d.status === 'queued'; target = inQueue ? 1 : Math.min(d.fear, 0.62); rank = queued }
      } else target = THREE.MathUtils.clamp((p * 1.15 - f.nerve) * 4 + 0.5, 0, 1)
      f.fear += (target - f.fear) * Math.min(1, step * 2)
      f.show += (show - f.show) * Math.min(1, step * 3)
      if (!deps) inQueue = f.fear > 0.66
      let goal = f.home, face = f.homeRot
      if (inQueue) {
        const q = pathPoint(world.queue.path, 0.6 + rank * world.queue.spacing * (deps ? 0.85 : 1.15))
        goal = q; face = q[3]; queued++
      }
      const dx = goal[0] - f.pos[0], dz = goal[2] - f.pos[2], dist = Math.hypot(dx, dz)
      if (dist > 0.05) {
        const mv = Math.min(dist, 4.5 * step)
        f.pos[0] += (dx / dist) * mv; f.pos[2] += (dz / dist) * mv
        f.rot = Math.atan2(dx, dz)
      } else f.rot = face
      f.pos[1] += (goal[1] - f.pos[1]) * Math.min(1, step * 6)
    })
    const wantCash = deps ? lv.cash : Math.max(0, 1 - (queued / PEOPLE_COUNT) * 1.6)
    amount.current += (wantCash - amount.current) * Math.min(1, step * (deps ? 2.5 : 0.8))

    perModel.forEach((list, m) => {
      const im = bodies.current[m]
      if (!im) return
      list.forEach((f, i) => {
        o.position.set(f.pos[0], f.pos[1], f.pos[2]); o.rotation.set(0, f.rot, 0); o.scale.setScalar(f.show < 0.02 ? 0 : f.show); o.updateMatrix()
        im.setMatrixAt(i, o.matrix)
      })
      im.instanceMatrix.needsUpdate = true
    })
    folk.forEach((f, i) => {
      if (f.fear < 0.5) col.copy(FEAR[0]).lerp(FEAR[1], f.fear * 2)
      else col.copy(FEAR[1]).lerp(FEAR[2], (f.fear - 0.5) * 2)
      const pulse = 1 + Math.sin(t * (2 + f.fear * 8) + i) * 0.06 * (0.4 + f.fear)
      o.rotation.set(0, 0, 0); o.position.set(f.pos[0], f.pos[1] + 0.03, f.pos[2])
      const vis = f.show < 0.02 ? 0 : f.show
      o.scale.set(pulse * vis, vis, pulse * vis); o.updateMatrix()
      ring.current.setMatrixAt(i, o.matrix); disc.current.setMatrixAt(i, o.matrix)
      o.scale.setScalar(vis); o.updateMatrix(); beam.current.setMatrixAt(i, o.matrix)
      o.position.y = f.pos[1] + pad.marker.y + Math.sin(t * 2 + i) * 0.05; o.rotation.y = t * 1.5 + i; o.updateMatrix()
      dia.current.setMatrixAt(i, o.matrix)
      const mine = deps && deps[i]?.isJudge && vis > 0   // a Customer's own Depositor: bigger, pulsing gold ring
      const gs = mine ? vis * (1 + Math.sin(t * 3) * 0.08) : 0
      o.rotation.set(0, 0, 0); o.position.set(f.pos[0], f.pos[1] + 0.05, f.pos[2]); o.scale.set(gs, gs ? vis : 0, gs); o.updateMatrix()
      gold.current.setMatrixAt(i, o.matrix)
      for (const im of [ring.current, disc.current, beam.current, dia.current]) im.setColorAt(i, col)
    })
    gold.current.instanceMatrix.needsUpdate = true
    for (const im of [ring.current, disc.current, beam.current, dia.current]) {
      im.instanceMatrix.needsUpdate = true
      if (im.instanceColor) im.instanceColor.needsUpdate = true
    }
  })
  return (
    <>
      {meshes.map((p, m) => (
        <instancedMesh key={m} ref={(el) => (bodies.current[m] = el)} args={[p.geometry, p.material, perModel[m].length]} frustumCulled={false} />
      ))}
      <instancedMesh ref={ring} args={[geo.ring, mats.solid, PEOPLE_COUNT]} frustumCulled={false} />
      <instancedMesh ref={disc} args={[geo.disc, mats.disc, PEOPLE_COUNT]} frustumCulled={false} />
      <instancedMesh ref={beam} args={[geo.beam, mats.beam, PEOPLE_COUNT]} frustumCulled={false} />
      <instancedMesh ref={dia} args={[geo.dia, mats.solid, PEOPLE_COUNT]} frustumCulled={false} />
      <instancedMesh ref={gold} args={[geo.gold, mats.gold, PEOPLE_COUNT]} frustumCulled={false} />
      <JudgeTags folk={folk} y={pad.marker.y + 0.9} />
    </>
  )
}

// Lights go out when the bank fails; the cyan brake gate drops half way across the door while the brake is on
// (it hangs from its top edge, so Depositors still walk under it) and lifts away when the brake comes off.
function Mood({ world }) {
  const bank = useGLTF(M + world.files.bank).scene, street = useGLTF(M + world.files.street).scene
  const mats = useMemo(() => {
    const names = new Set(world.materialsToDrive.lightsOut), out = new Map()
    for (const s of [bank, street]) s.traverse((o) => { if (o.isMesh && names.has(o.material.name)) out.set(o.material, Math.min(o.material.emissiveIntensity, 2.2)) })
    return out
  }, [bank, street, world])
  const gate = useMemo(() => bank.getObjectByName('BrakeGate'), [bank])
  const k = useRef(1)
  const shut = useRef(0)   // 0 = open, 1 = fully closed; the brake only goes to GATE_HALF
  const gateBox = useMemo(() => {
    if (!gate) return null
    const box = new THREE.Box3().setFromObject(gate)
    return { y: gate.position.y, h: box.max.y - box.min.y, sy: gate.scale.y }
  }, [gate])
  useFrame((_, dt) => {
    const lv = getLive()
    k.current += ((lv.connected && lv.failed ? 0 : 1) - k.current) * Math.min(1, dt * 1.5)
    mats.forEach((base, m) => (m.emissiveIntensity = base * k.current))
    if (gate) {
      const on = !!(lv.connected && (lv.world?.bank?.brakeOn ?? lv.brake?.on))
      shut.current += ((on ? GATE_HALF : 0) - shut.current) * Math.min(1, dt * 4)
      const c = shut.current
      gate.visible = c > 0.02
      gate.scale.y = gateBox.sy * Math.max(c, 0.001)
      gate.position.y = gateBox.y + (gateBox.h / 2) * (1 - c)   // keep the top edge where the closed gate's top was
      gate.updateMatrix()
    }
  })
  return null
}

function Slider({ panic }) {
  const connected = useLive().connected
  const [shown, setShown] = useState(25)
  useEffect(() => {
    const onKey = (e) => {
      const n = Number(e.key)
      if (n >= 1 && n <= 9) { panic.current = (n - 1) / 8; setShown(Math.round(panic.current * 100)) }
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [])
  if (connected) return null
  return (
    <div className="hud">
      <span>Panic (no server)</span>
      <input type="range" min="0" max="100" value={shown} onChange={(e) => { panic.current = e.target.value / 100; setShown(Number(e.target.value)) }} />
      <span>{shown}%</span>
    </div>
  )
}

function Lights({ world }) {
  return (
    <>
      <ambientLight color="#8a9bd0" intensity={0.4} />
      <hemisphereLight args={['#5b74c9', '#1a1612', 0.5]} />
      <directionalLight color="#7f9cff" intensity={0.9} position={[-30, 60, 60]} />
      {world.lamps.map((l, i) => <pointLight key={i} color="#ffcc88" intensity={60} distance={26} decay={2} position={l} />)}
      <pointLight color="#ffe2b0" intensity={320} distance={60} decay={2} position={[0, 14, 22]} />
      <pointLight color="#ffffff" intensity={220} distance={40} decay={2} position={[0, 12.5, -2]} />
    </>
  )
}

export default function App({ world }) {
  const panic = useRef(0.25), amount = useRef(1)
  const cam = world.camera
  useEffect(() => { connect() }, [])
  return (
    <>
      <Canvas style={{ position: 'fixed', inset: 0 }} dpr={[1, 1.5]} gl={{ antialias: true, powerPreference: 'high-performance' }} camera={{ position: [22, 15, 56], fov: 40, near: 0.5, far: 600 }}>
        <color attach="background" args={['#050814']} />
        <fog attach="fog" args={['#050814', 110, 300]} />
        <Lights world={world} />
        <Suspense fallback={null}>
          <Static file={world.files.bank} hide={['BrakeGate']} />
          <Static file={world.files.street} />
          <Static file={world.files.landmarks} />
          <Cars cars={world.cars} />
          <Cash world={world} amount={amount} />
          <Crowd world={world} panic={panic} amount={amount} />
          <Mood world={world} />
        </Suspense>
        <OrbitControls target={[-2, 9, -2]} maxPolarAngle={Math.PI / 2 - 0.03} minDistance={8} maxDistance={220} autoRotate={Q.get('orbit') === '1'} autoRotateSpeed={0.4} />
        {Q.get('bloom') !== '0' && (
          <EffectComposer multisampling={0}>
            <Bloom mipmapBlur luminanceThreshold={1.15} luminanceSmoothing={0.15} intensity={0.18} radius={0.6} />
            <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
          </EffectComposer>
        )}
        {Q.get('stats') === '1' && <Stats />}
      </Canvas>
      <Slider panic={panic} />
      <Hud />
    </>
  )
}
