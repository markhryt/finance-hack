// Rewind caption (p2): we branched the Archil disk from the pre-headline checkpoint and are
// replaying the same headline with RUN off. Data: live.rewind from ./live.js (rewind event,
// archil/CONTRACT.md §3). Stays up for the whole replay; cleared by the next reset.
import React from 'react'
import { useLive } from './live.js'

export default function RewindCaption() {
  const { rewind, safety, failed } = useLive()
  if (!rewind) return null
  const ms = Number.isFinite(rewind.ms) ? `${rewind.ms} ms` : null
  return (
    <div className="ap ap-rewind">
      <span className="ap-tag">Archil rewind</span>
      {rewind.simulated && <span className="ap-fallback">FALLBACK · not measured</span>}
      <h2>
        Same headline. <span className={safety ? '' : 'ap-off'}>RUN {safety ? 'ON' : 'OFF'}.</span>
        {failed && <span className="ap-off"> The bank failed.</span>}
      </h2>
      <div className="ap-sub ap-dim">
        {rewind.error
          ? `Rewind fell back: ${rewind.error}`
          : <>
              Branch <span className="ap-mono" style={{ color: '#dfe7ff' }}>{rewind.branch}</span> from checkpoint{' '}
              <span className="ap-mono">{rewind.fromCheckpoint}</span>
              {ms && <> · restored in <b style={{ color: '#dfe7ff' }}>{ms}</b></>}
              {Number.isFinite(rewind.restoredTick) && <> · tick {rewind.restoredTick}</>}
            </>}
      </div>
    </div>
  )
}
