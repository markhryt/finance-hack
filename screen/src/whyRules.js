// Why-card rules: explains ONE depositor's current status from the real sim state the server sends.
// Rule trace. No LLM. Every line mirrors sim/src/step.ts. The per-term fear amounts are NOT in the world
// state (and include random jitter and sensitivity), so they are never shown.

// sim/src/step.ts statusFromFear (lines 51-58): queued at fear >= 0.7, stays queued while >= 0.45,
// worried at >= 0.35, else calm. `gone` never changes.
export const JOIN_AT = 0.7
export const STAY_UNTIL = 0.45
export const WORRIED_AT = 0.35
// sim/src/step.ts friend contagion (lines 406-418): a friend pushes fear up when their fear > 0.42.
// The sim reads the friends' fears from the previous tick; we count from the latest state the server sent.
export const FRIEND_AFRAID_ABOVE = 0.42

/** Same rule as statusFromFear in sim/src/step.ts, plus the committed override (step.ts line 439). */
export function statusFromFear(fear, current, committed) {
  if (current === 'gone') return 'gone'
  if (committed) return 'queued'
  if (fear >= JOIN_AT) return 'queued'
  if (current === 'queued' && fear >= STAY_UNTIL) return 'queued'
  if (fear >= WORRIED_AT) return 'worried'
  return 'calm'
}

/** sim/src/step.ts lines 382-385: RUN's honest message is calming everyone. */
export function honestCalmActive(bank) {
  return !!bank && bank.lieActiveUntilTick === null && !bank.lieExposed &&
    /unconfirmed|insured up to|no source confirms|recalled/i.test(bank.message ?? '')
}
/** sim/src/step.ts line 386: the bank's temporary lie ("all deposits guaranteed") is still holding. */
export function lieCalmActive(bank, tick) {
  return !!bank && bank.lieActiveUntilTick != null && tick < bank.lieActiveUntilTick
}

/** Fear to 2 decimals, rounded DOWN so a shown comparison against a 2-decimal threshold is always true. */
export function fear2(fear) {
  const milli = Math.round((fear ?? 0) * 1000) // the sim stores fear to 3 decimals (step.ts line 438)
  return (Math.floor(milli / 10) / 100).toFixed(2)
}

const money = (n) => '$' + Math.round(n ?? 0).toLocaleString('en-US')
const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten']

export const STATUS_LABEL = { calm: 'CALM', worried: 'WORRIED', queued: 'IN LINE', gone: 'WITHDREW' }

export function friendsAfraid(dep, world) {
  const fearById = new Map((world.depositors ?? []).map((d) => [d.id, d.fear]))
  let afraid = 0
  let total = 0
  for (const fid of dep.friends ?? []) {
    const f = fearById.get(fid)
    if (f === undefined) continue
    total++
    if (f > FRIEND_AFRAID_ABOVE) afraid++
  }
  return { afraid, total }
}

/**
 * explain(dep, world, opts) -> { name, status, statusLabel, quote, reasons: [{label, value}], decision }
 * opts.paid: the amount paid out to a `gone` depositor. The sim zeroes `balance` on payout (step.ts line 478),
 * so the caller remembers the last balance it saw.
 */
export function explain(dep, world, opts = {}) {
  const bank = world.bank ?? {}
  const tick = world.tick ?? 0
  const status = dep.status
  const rumor = world.rumor ?? null
  const readPost = rumor ? (dep.readPostIds ?? []).includes(rumor.id) : false
  const { afraid, total } = friendsAfraid(dep, world)
  const honest = honestCalmActive(bank)
  const lie = lieCalmActive(bank, tick)
  const lineLen = (world.depositors ?? []).filter((d) => d.status === 'queued').length

  const r = {
    pressed: dep.committed ? { label: 'Pressed withdraw', value: 'yes' } : null,
    friends: total > 0 ? { label: 'Friends afraid', value: `${afraid} of ${total}` } : null,
    post: rumor ? { label: 'Read the post', value: readPost ? 'yes' : 'no' } : null,
    pass: { label: 'Verified Pass', value: dep.hasPass ? 'yes' : 'no' },
    notice: honest ? { label: "RUN's verified notice", value: 'live' } : lie ? { label: "Bank said it's safe (temporary)", value: 'live' } : null,
    line: status === 'queued' ? { label: 'Line at the door', value: `${lineLen} ${lineLen === 1 ? 'person' : 'people'}` } : null,
  }
  // Reasons pushing fear up come first while afraid; the calming ones first while calm/worried under a calming message.
  const calming = (status === 'calm' || status === 'worried') && (honest || lie)
  const order = calming
    ? [r.pressed, r.pass, r.notice, r.friends, r.post]
    : afraid > 0
      ? [r.pressed, r.friends, r.post, r.pass, r.notice, r.line]
      : [r.pressed, r.post, r.friends, r.pass, r.notice, r.line]
  const reasons = order.filter(Boolean).slice(0, 3)

  let quote
  if (status === 'gone') quote = 'Got my money out.'
  else if (dep.committed) quote = 'I pressed withdraw. Get me out.'
  else if (calming && honest && dep.hasPass) quote = "RUN's notice reached my Pass."
  else if (calming && honest) quote = "RUN's notice says it's unconfirmed."
  else if (calming && lie) quote = "The bank says it's fine..."
  else if (status !== 'calm' && afraid >= 2) quote = `${WORDS[afraid] ?? afraid} of my friends are scared too.`
  else if (status !== 'calm' && readPost) quote = 'I read the post. Is it true?'
  else if (status !== 'calm' && afraid === 1) quote = 'One of my friends is scared.'
  else if (status === 'queued') quote = "Everyone's lining up. Me too."
  else if (status === 'worried') quote = 'Something feels off.'
  else quote = 'Nothing to worry about.'

  // Decision: same operators as statusFromFear in sim/src/step.ts.
  const f = fear2(dep.fear)
  let decision
  const paid = dep.balance > 0 ? dep.balance : opts.paid
  if (status === 'gone') decision = paid > 0 ? `Withdrew ${money(paid)}` : 'Paid out → left the bank'
  else if (dep.committed) decision = 'Pressed withdraw → in line'
  else if (status === 'queued') decision = `Fear ${f} (joins at ≥ 0.70, stays until < 0.45) → in line for ${money(dep.balance)}`
  else if (status === 'worried') decision = `Fear ${f} ≥ 0.35 → worried, not in line`
  else decision = `Fear ${f} < 0.35 → stays`

  return { name: dep.name, status, statusLabel: STATUS_LABEL[status] ?? String(status).toUpperCase(), quote, reasons, decision }
}
