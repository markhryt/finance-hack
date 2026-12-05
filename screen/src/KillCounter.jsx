// Kill-the-Bodyguard counter (p2). We stop and delete RUN's worker sandbox on Archil, a
// replacement mounts the same disk and recounts RUN's decisions from it. Data: live.kill from
// ./live.js (archil_kill event, archil/CONTRACT.md §3). Renders nothing until the first kill.
// Wording: the sandbox is stopped and deleted, never "crashed".
// Under it, when the engine's MongoDB ledger is live: the same decisions recounted in Atlas
// (ledgerCount/ledgerExpected, ledgerMode "live"). Nothing shows when it is off or timed out.
import React from 'react'
import { useLive } from './live.js'

export default function KillCounter() {
  const { kill } = useLive()
  if (!kill) return null
  const lost = kill.decisionsLost ?? 0
  const ms = Number.isFinite(kill.recoveryMs) && kill.recoveryMs > 0 ? kill.recoveryMs : null
  return (
    <div className="ap ap-kill">
      <span className="ap-tag">Kill test · Archil sandbox</span>
      {kill.simulated && <span className="ap-fallback">FALLBACK · not measured</span>}
      <div className="ap-kill-row">
        <div>
          <div className="ap-big">{kill.sandboxesKilled ?? 0}</div>
          <div className="ap-label">Sandboxes stopped</div>
        </div>
        <div>
          <div className={`ap-big ${lost === 0 ? 'ok' : 'bad'}`}>{lost}</div>
          <div className="ap-label">Decisions lost</div>
        </div>
        {ms !== null && (
          <div>
            <div className="ap-big">{ms}<span style={{ fontSize: 22 }}> ms</span></div>
            <div className="ap-label">Back up in</div>
          </div>
        )}
      </div>
      <div className="ap-kill-foot ap-dim">
        {kill.error
          ? `Kill test failed: ${kill.error}`
          : <>
              <span className="ap-mono">{kill.killedSandbox}</span> stopped + deleted → <span className="ap-mono" style={{ color: '#dfe7ff' }}>{kill.newSandbox}</span> on the same disk
              {Number.isFinite(kill.decisionsOnDisk) && <> · {kill.decisionsOnDisk} decision{kill.decisionsOnDisk === 1 ? '' : 's'} still on disk</>}
            </>}
      </div>
      {kill.ledgerMode === 'live' && Number.isFinite(kill.ledgerCount) && (
        // Independent check: the same decisions counted again in the MongoDB Atlas ledger.
        <div className="ap-ledger">
          <span className="ap-ledger-name">MongoDB Atlas ledger</span>
          <span className={`ap-mono ${kill.ledgerCount === kill.ledgerExpected ? 'ok' : 'bad'}`}>
            {kill.ledgerCount}/{kill.ledgerExpected ?? '?'}{kill.ledgerCount === kill.ledgerExpected ? ' ✓' : ''}
          </span>
        </div>
      )}
    </div>
  )
}
