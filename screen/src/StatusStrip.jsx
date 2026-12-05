import './status-strip.css';
import { useLive } from './live.js';

const SPIKE_PHASES = ['panic', 'tracing', 'futures', 'defending'];
const num = Number.isFinite;

function spikeParts(spike) {
  const parts = [];
  if (num(spike.multiple)) parts.push(`${spike.multiple.toFixed(1)}× normal withdrawals`);
  if (num(spike.outflowPerSec)) {
    const o = spike.outflowPerSec;
    const money = Math.abs(o) < 1000 ? Math.round(o).toLocaleString() : `${Math.round(o / 1000)}k`;
    parts.push(`$${money} leaving per second`);
  }
  if (num(spike.queued)) parts.push(`${spike.queued} in line`);
  return parts;
}

export default function StatusStrip() {
  const live = useLive();
  if (!live || !live.connected) return null;

  const { phase, spike, trace } = live;

  // Only when RUN is on and its own detector fired (the server also sends a bare spike with no numbers).
  // With the graded-response ladder on screen, the ladder tells this story: the spike card stays hidden so the two never stack.
  const showSpike = !!spike && live.safety !== false && spike.detected !== false && SPIKE_PHASES.includes(phase) && !live.world?.ladder;
  const showSlowed =
    live.safety !== false &&
    (phase === 'tracing' || phase === 'futures') &&
    !live.failed &&
    !live.world?.ladder;

  if (!showSpike && !showSlowed) return null;

  let parts = [];
  let reason = null;
  if (showSpike) {
    parts = spikeParts(spike);
    if (parts.length === 0 && spike.reason) reason = String(spike.reason);
  }

  const hasReach = !!trace && num(trace.readIt) && num(trace.viaFriend);
  const showTrace = showSpike && !!trace && (!!trace.poster || hasReach);

  return (
    <div className="ss-root">
      {showSpike && (
        <div className="ss-card ss-spike">
          <div className="ss-label ss-label-red">RUN DETECTED A SPIKE</div>
          {parts.length > 0 && (
            <div className="ss-big">
              {parts.map((p, i) => (
                <span className="ss-part" key={i}>
                  {p}
                </span>
              ))}
            </div>
          )}
          {reason && <div className="ss-big ss-reason">{reason}</div>}
          {showTrace && (
            <div className="ss-trace">
              {trace.poster && (
                <span>
                  Patient Zero: <b>{trace.poster}</b>
                </span>
              )}
              {hasReach && (
                <span>
                  {trace.readIt} read it, {trace.viaFriend} heard from a friend
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {showSlowed && (
        <div className="ss-card ss-slowed">
          <div className="ss-slowed-head">
            <span className="ss-dot" />
            <span className="ss-slowed-title">TIME SLOWED</span>
          </div>
          <div className="ss-slowed-sub">
            RUN is thinking. The crowd is held while it traces the source and tests 20 futures.
          </div>
        </div>
      )}
    </div>
  );
}
