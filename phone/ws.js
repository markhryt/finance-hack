// Reconnecting WebSocket client shared by /join and /op.
// Backoff with jitter, immediate retry when the page becomes visible or the network returns,
// a stale-socket watchdog (the server broadcasts state every 250 ms), a parse guard, and full cleanup on close().
// send() returns true only when the message was handed to an open socket.
export function connect(role, { onState, onEvent, onYou, onNotice, onStatus, extra = "" }) {
  const BASE_MS = 500, MAX_MS = 8000;
  const STALE_MS = 6000;       // no message for this long on an "open" socket means it is dead
  const RESUME_STALE_MS = 3000; // stricter check right after the page comes back to the foreground
  const CONNECT_MS = 8000;     // give up on a socket that never finishes opening
  let ws = null, closed = false, up = false, attempt = 0;
  let retryTimer = null, connectTimer = null, watchdog = null;
  let lastMsg = 0, startedAt = 0;

  const setUp = (v) => { if (up === v) return; up = v; try { onStatus?.(v); } catch (e) { console.error(e); } };
  const drop = () => {
    clearTimeout(connectTimer); connectTimer = null;
    const s = ws; ws = null;
    if (!s) return;
    s.onopen = s.onclose = s.onmessage = s.onerror = null;
    try { s.close(); } catch { /* already closed */ }
  };
  const schedule = () => {
    if (closed || retryTimer) return;
    const ceiling = Math.min(MAX_MS, BASE_MS * 2 ** attempt++);
    retryTimer = setTimeout(() => { retryTimer = null; open(); }, ceiling * (0.5 + Math.random() * 0.5));
  };
  const lost = () => { drop(); setUp(false); schedule(); };

  function open() {
    if (closed) return;
    clearTimeout(retryTimer); retryTimer = null;
    drop();
    const proto = location.protocol === "https:" ? "wss" : "ws";
    let sock;
    try { sock = new WebSocket(`${proto}://${location.host}/ws?role=${role}${extra}`); }
    catch { setUp(false); schedule(); return; }
    ws = sock; startedAt = Date.now(); lastMsg = startedAt;
    connectTimer = setTimeout(() => { if (ws === sock && sock.readyState !== 1) lost(); }, CONNECT_MS);
    sock.onopen = () => {
      if (ws !== sock) return;
      clearTimeout(connectTimer); connectTimer = null;
      attempt = 0; lastMsg = Date.now(); setUp(true);
    };
    sock.onclose = () => { if (ws === sock) lost(); };
    sock.onerror = () => { /* onclose follows */ };
    sock.onmessage = (e) => {
      if (ws !== sock) return;
      lastMsg = Date.now();
      let m;
      try { m = JSON.parse(e.data); } catch { return; }
      if (!m || typeof m !== "object") return;
      try {
        if (m.t === "state" && m.world) onState?.(m.world);
        else if (m.t === "event" && m.event) onEvent?.(m.event);
        else if (m.t === "you" && typeof m.id === "string") onYou?.(m.id);
        else if (m.t === "notice" && typeof m.text === "string") onNotice?.(m.text);
      } catch (err) { console.error(err); }
    };
  }

  // Foreground / network-return: retry now instead of waiting out the backoff, and replace a socket that went stale.
  const wake = () => {
    if (closed || document.visibilityState === "hidden") return;
    const age = Date.now() - lastMsg;
    if (ws && ws.readyState === 1 && age < RESUME_STALE_MS) return;
    if (ws && ws.readyState === 0 && Date.now() - startedAt < RESUME_STALE_MS) return;
    attempt = 0; setUp(false); open();
  };
  const onOnline = () => { if (!closed) { attempt = 0; wake(); } };
  document.addEventListener("visibilitychange", wake);
  window.addEventListener("online", onOnline);
  window.addEventListener("pageshow", wake);
  watchdog = setInterval(() => {
    if (!closed && ws && ws.readyState === 1 && Date.now() - lastMsg > STALE_MS) lost();
  }, 2000);

  open();
  return {
    send(m) {
      if (!ws || ws.readyState !== 1) return false;
      try { ws.send(JSON.stringify(m)); return true; } catch { return false; }
    },
    close() {
      closed = true;
      clearTimeout(retryTimer); clearInterval(watchdog); retryTimer = watchdog = null;
      document.removeEventListener("visibilitychange", wake);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("pageshow", wake);
      drop(); setUp(false);
    },
  };
}
