// Archil diff drawer (p2): what RUN's defense changed on the Archil disk, between the
// pre-brake and post-brake checkpoints. Data: live.diff from ./live.js (archil_diff event,
// archil/CONTRACT.md §3). Renders nothing until the diff arrives; collapses to a chip when the
// kill beat arrives (or after OPEN_MS) so the kill counter has the stage.
import React, { useEffect, useState } from 'react'
import { useLive } from './live.js'

const OPEN_MS = 20000
const MAX_FILES = 3
const MAX_LINES = 3

export default function DiffDrawer() {
  const { diff, kill } = useLive()
  const [open, setOpen] = useState(true)
  useEffect(() => {
    if (!diff) return
    setOpen(true)
    const t = setTimeout(() => setOpen(false), OPEN_MS)
    return () => clearTimeout(t)
  }, [diff])
  if (!diff) return null

  const files = diff.files ?? []
  const changes = files.reduce((n, f) => n + (f.lines?.length || 1), 0)
  const fallback = diff.simulated && <span className="ap-fallback">FALLBACK · not measured</span>
  const ms = Number.isFinite(diff.ms) ? `${diff.ms} ms` : ''

  if (!open || kill) {
    return (
      <div className="ap ap-chip">
        <span className="ap-tag">Archil diff</span> · {files.length} files · {changes} changes{ms && ` · ${ms}`}{fallback}
      </div>
    )
  }
  return (
    <div className="ap ap-diff">
      <span className="ap-tag">Archil diff</span>{fallback}
      <h2>What RUN changed on disk</h2>
      <div className="ap-range ap-mono ap-dim">
        {diff.from ?? '?'} → {diff.to ?? '?'}{ms && <> · <b style={{ color: '#dfe7ff' }}>{ms}</b></>}
      </div>
      {files.length === 0 && <div className="ap-dim">No files changed{diff.error ? ` (${diff.error})` : ''}.</div>}
      {files.slice(0, MAX_FILES).map((f) => (
        <div className="ap-file" key={f.path}>
          <div className="ap-file-head">
            <span className={`ap-change ${f.change ?? 'modified'}`}>{f.change ?? 'modified'}</span>
            <span className="ap-mono">{f.path}</span>
          </div>
          {(f.lines ?? []).slice(0, MAX_LINES).map((l, i) => <div className="ap-line ap-mono" key={i}>{l}</div>)}
          {(f.lines?.length ?? 0) > MAX_LINES && <div className="ap-line ap-dim">… +{f.lines.length - MAX_LINES} more</div>}
        </div>
      ))}
      {files.length > MAX_FILES && <div className="ap-dim" style={{ marginTop: 8 }}>… +{files.length - MAX_FILES} more files</div>}
    </div>
  )
}
