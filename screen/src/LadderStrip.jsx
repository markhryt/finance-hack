import './ladder-strip.css';
import { useLive } from './live.js';

const STEPS = [
  { id: 'pace', title: 'Pace the line' },
  { id: 'notice', title: 'Honest notice' },
  { id: 'liquidity', title: 'Bring in cash' },
  { id: 'recall', title: 'Verified Recall' },
  { id: 'release', title: 'Lift the limits' },
];

export default function LadderStrip() {
  const live = useLive();
  const ladder = live?.world?.ladder;
  if (!live?.connected || !ladder || typeof ladder !== 'object') return null;

  const fired = Array.isArray(ladder.steps) ? ladder.steps : [];
  // Latest entry per id wins (for example several cash tranches).
  const byId = {};
  for (const s of fired) {
    if (s && typeof s.id === 'string') byId[s.id] = s;
  }

  let currentIndex = -1;
  STEPS.forEach((def, i) => {
    if (byId[def.id]) currentIndex = i;
  });

  const borrowed = Number(ladder.borrowed);
  const showBorrowed = Number.isFinite(borrowed) && borrowed > 0;

  return (
    <div className="ls-root">
      <div className={`ls-card${showBorrowed ? ' has-cost' : ''}`}>
        {STEPS.map((def, i) => {
          const s = byId[def.id];
          const done = !!s;
          const state = done ? (i === currentIndex ? 'is-done is-current' : 'is-done') : 'is-pending';
          const title = done && typeof s.title === 'string' && s.title ? s.title : def.title;
          const detail = done && typeof s.detail === 'string' ? s.detail : '';
          const ms = done ? Number(s.msSinceHeadline) : NaN;
          return (
            <div key={def.id} className={`ls-step ${state}`}>
              <div className="ls-head">
                <span className="ls-num">{i + 1}</span>
                {i < STEPS.length - 1 && <span className="ls-line" />}
              </div>
              <div className="ls-title">{title}</div>
              {done && (
                <div className="ls-body">
                  {detail && <div className="ls-detail">{detail}</div>}
                  {Number.isFinite(ms) && (
                    <div className="ls-time">{`${(ms / 1000).toFixed(1)} s`} after the headline</div>
                  )}
                </div>
              )}
            </div>
          );
        })}
        {showBorrowed && (
          <div className="ls-cost">
            <div className="ls-cost-label">Borrowed</div>
            <div className="ls-cost-value">${borrowed.toLocaleString('en-US')}</div>
            <div className="ls-cost-note">a real cost</div>
          </div>
        )}
      </div>
    </div>
  );
}
