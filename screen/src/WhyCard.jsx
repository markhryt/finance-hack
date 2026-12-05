// Why-card (p2): explains ONE "hero" depositor's current behaviour from the real sim state. Rule trace. No LLM.
// Rules live in whyRules.js (mirrors sim/src/step.ts). Hero picking:
//   1. a judge's agent (isJudge) whose status just changed always wins
//   2. panic: the first depositor whose status became queued
//   3. after RUN's recall: a Pass holder who just became calm
//   4. RUN-off replay (safety false): the first to become gone
// Each hero is held for at least 5 s; its numbers update live while held.
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useLive } from './live.js'
import { explain } from './whyRules.js'
import './whycard.css'

const HOLD_MS = 5000
const SHOW_PHASES = new Set(['panic', 'tracing', 'futures', 'defending', 'saved'])

function pickHero(prev, world, live) {
  const changed = []
  for (const d of world.depositors ?? []) {
    const was = prev.get(d.id)
    if (was !== undefined && was !== d.status) changed.push(d)
  }
  const judge = changed.find((d) => d.isJudge)
  if (judge) return { id: judge.id, force: true }
  if (!live.safety) {
    const gone = changed.find((d) => d.status === 'gone')
    if (gone) return { id: gone.id }
  }
  if (live.recall) {
    const calmed = changed.find((d) => d.hasPass && d.status === 'calm')
    if (calmed) return { id: calmed.id }
  }
  if (world.phase === 'panic') {
    const queued = changed.find((d) => d.status === 'queued')
    if (queued) return { id: queued.id }
  }
  return null
}

export default function WhyCard() {
  const live = useLive()
  const world = live.world
  const prevRef = useRef({ runId: null, statuses: new Map() })
  const heroRef = useRef({ id: null, since: 0 })
  const [heroId, setHeroId] = useState(null)
  const cardRef = useRef(null)
  const [place, setPlace] = useState({ top: 108, hidden: false })
  const paidRef = useRef(new Map()) // last non-zero balance per depositor: the sim zeroes it on payout

  useEffect(() => {
    if (!world) return
    const prev = prevRef.current
    if (prev.runId !== world.runId) {
      prev.runId = world.runId
      prev.statuses = new Map()
      heroRef.current = { id: null, since: 0 }
      setHeroId(null)
    }
    const now = Date.now()
    const pick = pickHero(prev.statuses, world, live)
    const h = heroRef.current
    const held = h.id && now - h.since < HOLD_MS
    if (pick && pick.id !== h.id && (pick.force || !held)) {
      heroRef.current = { id: pick.id, since: now }
      setHeroId(pick.id)
    } else if (!h.id) {
      // Nothing changed yet: fall back to a judge's agent, else the most afraid one still in the bank.
      const deps = (world.depositors ?? []).filter((d) => d.status !== 'gone')
      const fb = deps.find((d) => d.isJudge) ?? deps.slice().sort((a, b) => b.fear - a.fear)[0]
      if (fb && SHOW_PHASES.has(world.phase)) {
        heroRef.current = { id: fb.id, since: now }
        setHeroId(fb.id)
      }
    }
    for (const d of world.depositors ?? []) if (d.balance > 0) paidRef.current.set(d.id, d.balance)
    prev.statuses = new Map((world.depositors ?? []).map((d) => [d.id, d.status]))
  }, [world]) // eslint-disable-line react-hooks/exhaustive-deps

  const visible = !!world && (SHOW_PHASES.has(live.phase) || (!live.safety && live.phase === 'dead'))
  const dep = visible && heroId ? world.depositors?.find((d) => d.id === heroId) : null
  const compact = !!live.futures

  // Compact mode sits under the futures grid (same top-left column), only if it clears the headline lower third.
  useLayoutEffect(() => {
    if (!dep) return
    let next = { top: 108, hidden: false }
    if (compact) {
      const grid = document.querySelector('.hud-futures')?.getBoundingClientRect()
      const headline = document.querySelector('.hud-headline')?.getBoundingClientRect()
      const top = grid ? Math.round(grid.bottom + 12) : 108
      const limit = (headline ? headline.top : window.innerHeight) - 12
      const h = cardRef.current?.offsetHeight ?? 0
      next = { top, hidden: top + h > limit }
    }
    // The rewind caption (top centre) can reach this column on narrower screens: drop below it.
    const rw = document.querySelector('.ap-rewind')?.getBoundingClientRect()
    const right = cardRef.current?.getBoundingClientRect().right ?? 492
    if (rw && rw.left < right && rw.bottom + 12 > next.top) next = { ...next, top: Math.round(rw.bottom + 12) }
    if (next.top !== place.top || next.hidden !== place.hidden) setPlace(next)
  })

  if (!dep) return null
  const x = explain(dep, world, { paid: paidRef.current.get(dep.id) })
  return (
    <div
      ref={cardRef}
      className={`why why-${x.status}${compact ? ' why-compact' : ''}`}
      style={{ top: place.top, visibility: place.hidden ? 'hidden' : 'visible' }}
      key={dep.id}
    >
      <div className="why-head">
        <span className="why-name">{x.name}</span>
        <span className="why-dot" />
        <span className="why-status">{x.statusLabel}</span>
        <span className="why-tag">Rule trace. No LLM.</span>
      </div>
      <p className="why-quote">“{x.quote}”</p>
      {!compact && x.reasons.length > 0 && (
        <div className="why-reasons">
          {x.reasons.map((r) => (
            <div className="why-reason" key={r.label}>
              <span>{r.label}</span>
              <b>{r.value}</b>
            </div>
          ))}
        </div>
      )}
      <p className="why-decision">{x.decision}</p>
    </div>
  )
}
