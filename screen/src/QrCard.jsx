import { useEffect, useState } from 'react'
import { useLive } from './live.js'
import './qr-card.css'

const stripProtocol = (url) => String(url || '').replace(/^https?:\/\//i, '').replace(/\/$/, '')
const shortName = (name) => {
  const s = String(name ?? '').trim()
  return s.length > 16 ? s.slice(0, 16) : s
}

export default function QrCard() {
  const live = useLive()
  const [joinUrl, setJoinUrl] = useState(() => location.origin + '/join')
  const [imgOk, setImgOk] = useState(true)

  useEffect(() => {
    let alive = true
    fetch('/config.json')
      .then((r) => (r.ok ? r.json() : null))
      .then((cfg) => {
        if (alive && cfg && typeof cfg.joinUrl === 'string' && cfg.joinUrl) setJoinUrl(cfg.joinUrl)
      })
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [])

  if (!live || !live.connected) return null

  const big = live.phase === 'idle'
  const depositors = Array.isArray(live.world?.depositors) ? live.world.depositors : []
  const joined = depositors.filter((d) => d && d.isJudge === true)
  const count = joined.length
  const names = joined.slice(0, 6).map((d) => shortName(d.name)).filter(Boolean)
  const url = stripProtocol(joinUrl)
  const hidden = !big && Boolean(live.diff || live.kill)

  const qr = imgOk ? (
    <div className="qr-tile">
      <img src="/qr.svg" alt="QR code to join" onError={() => setImgOk(false)} />
    </div>
  ) : null

  return (
    <div className={'qr-root ' + (big ? 'qr-big' : 'qr-corner') + (hidden ? ' qr-hidden' : '')}>
      <div className="qr-card">
        {qr}
        {big ? (
          <div className="qr-text">
            <div className="qr-label qr-label-gold">JOIN THE CROWD</div>
            <div className="qr-headline">Scan to become a depositor</div>
            <div className="qr-url">{url}</div>
            <div className="qr-count">
              <span className="qr-count-n">{count}</span> {count === 1 ? 'person joined' : 'people joined'}
            </div>
            {names.length > 0 && (
              <div className="qr-names">
                {names.map((n, i) => (
                  <span className="qr-name" key={i}>
                    {n}
                  </span>
                ))}
                {count > names.length && <span className="qr-more">+{count - names.length} more</span>}
              </div>
            )}
          </div>
        ) : (
          <div className="qr-text">
            <div className="qr-label">Join</div>
            <div className="qr-url">{url}</div>
            <div className="qr-count">
              <span className="qr-count-n">{count}</span> joined
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
