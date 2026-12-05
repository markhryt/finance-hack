// Run: node --test screen/src/whyRules.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import { explain, statusFromFear, fear2 } from './whyRules.js'

const dep = (o) => ({ id: 'a', name: 'Maya', balance: 12400, fear: 0.2, status: 'calm', hasPass: false, isJudge: false, friends: [], readPostIds: [], ...o })
const friend = (id, fear) => dep({ id, name: id, fear })
const bank = (o = {}) => ({ message: 'Welcome', lieActiveUntilTick: null, lieExposed: false, brakeOn: false, ...o })
const world = (depositors, o = {}) => ({ tick: 50, bank: bank(), rumor: { id: 'p1', active: true }, depositors, ...o })

test('queued: fear >= 0.70, friends afraid counted at > 0.42', () => {
  const me = dep({ fear: 0.744, status: 'queued', friends: ['f1', 'f2', 'f3', 'f4'], readPostIds: ['p1'] })
  const w = world([me, friend('f1', 0.5), friend('f2', 0.43), friend('f3', 0.9), friend('f4', 0.42)])
  const x = explain(me, w)
  assert.equal(x.statusLabel, 'IN LINE')
  assert.deepEqual(x.reasons[0], { label: 'Friends afraid', value: '3 of 4' })
  assert.deepEqual(x.reasons[1], { label: 'Read the post', value: 'yes' })
  assert.equal(x.quote, 'Three of my friends are scared too.')
  assert.equal(x.decision, 'Fear 0.74 (joins at ≥ 0.70, stays until < 0.45) → in line for $12,400')
})

test('worried', () => {
  const me = dep({ fear: 0.48, status: 'worried', readPostIds: ['p1'] })
  const x = explain(me, world([me]))
  assert.equal(x.statusLabel, 'WORRIED')
  assert.equal(x.quote, 'I read the post. Is it true?')
  assert.equal(x.decision, 'Fear 0.48 ≥ 0.35 → worried, not in line')
})

test('calm: never rounds up across the threshold', () => {
  const me = dep({ fear: 0.349 })
  const x = explain(me, world([me], { rumor: null }))
  assert.equal(x.decision, 'Fear 0.34 < 0.35 → stays')
  assert.equal(fear2(0.29), '0.29')
  assert.equal(fear2(0.7), '0.70')
})

test('gone', () => {
  const me = dep({ status: 'gone', fear: 0.9 })
  const x = explain(me, world([me]))
  assert.equal(x.statusLabel, 'WITHDREW')
  assert.equal(x.decision, 'Withdrew $12,400')
  assert.equal(x.quote, 'Got my money out.')
})

test('committed: in line regardless of fear', () => {
  const me = dep({ status: 'queued', fear: 0.1, committed: true })
  const x = explain(me, world([me]))
  assert.equal(x.reasons[0].label, 'Pressed withdraw')
  assert.equal(x.decision, 'Pressed withdraw → in line')
  assert.equal(statusFromFear(0.1, 'calm', true), 'queued')
})

test('honest calm (RUN recall notice) with a Pass', () => {
  const me = dep({ fear: 0.25, hasPass: true, readPostIds: ['p1'] })
  const w = world([me], { bank: bank({ message: 'RUN recalled the post: no source confirms it.' }) })
  const x = explain(me, w)
  assert.deepEqual(x.reasons.slice(0, 2), [{ label: 'Verified Pass', value: 'yes' }, { label: "RUN's verified notice", value: 'live' }])
  assert.equal(x.quote, "RUN's notice reached my Pass.")
  assert.equal(x.decision, 'Fear 0.25 < 0.35 → stays')
})

test('lie calm is temporary and not shown once exposed', () => {
  const me = dep({ fear: 0.3 })
  const w = world([me], { tick: 10, bank: bank({ message: 'ALL DEPOSITS GUARANTEED', lieActiveUntilTick: 40 }) })
  const x = explain(me, w)
  assert.ok(x.reasons.some((r) => r.label === "Bank said it's safe (temporary)"))
  assert.equal(x.quote, "The bank says it's fine...")
  const exposed = world([me], { tick: 41, bank: bank({ message: 'Correction: insured up to $250k', lieActiveUntilTick: null, lieExposed: true }) })
  assert.ok(!explain(me, exposed).reasons.some((r) => /notice|safe/.test(r.label)))
})

test('statusFromFear mirrors the sim, incl. hysteresis', () => {
  assert.equal(statusFromFear(0.7, 'calm'), 'queued')
  assert.equal(statusFromFear(0.5, 'queued'), 'queued')
  assert.equal(statusFromFear(0.5, 'worried'), 'worried')
  assert.equal(statusFromFear(0.44, 'queued'), 'worried')
  assert.equal(statusFromFear(0.34, 'worried'), 'calm')
  assert.equal(statusFromFear(0.1, 'gone'), 'gone')
})

test('gone after payout: the sim zeroes balance, so the caller passes the amount it last saw', () => {
  const me = dep({ status: 'gone', balance: 0 })
  assert.equal(explain(me, world([me]), { paid: 9000 }).decision, 'Withdrew $9,000')
  assert.equal(explain(me, world([me])).decision, 'Paid out → left the bank')
})
