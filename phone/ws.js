// Tiny reconnecting WebSocket client shared by /join and /op.
export function connect(role, { onState, onEvent, onYou, onNotice, onStatus, extra = "" }) {
  let ws, closed = false;
  const open = () => {
    const proto = location.protocol === "https:" ? "wss" : "ws";
    ws = new WebSocket(`${proto}://${location.host}/ws?role=${role}${extra}`);
    ws.onopen = () => onStatus?.(true);
    ws.onclose = () => { onStatus?.(false); if (!closed) setTimeout(open, 800); };
    ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.t === "state") onState?.(m.world);
      else if (m.t === "event") onEvent?.(m.event);
      else if (m.t === "you") onYou?.(m.id);
      else if (m.t === "notice") onNotice?.(m.text);
    };
  };
  open();
  return { send: (m) => ws?.readyState === 1 && ws.send(JSON.stringify(m)), close: () => { closed = true; ws.close(); } };
}
