// Shared contract (copied verbatim from docs/BUILD-PLAN.md). Change only after a decision in status/decisions.md.
export interface Depositor {
  id: string;
  name: string;
  balance: number;
  fear: number; // 0..1
  status: "calm" | "worried" | "queued" | "gone";
  hasPass: boolean;
  isJudge: boolean;
  friends: string[];
  readPostIds: string[];
}

export interface Post {
  id: string;
  text: string;
  poster: string;
  claimsSource?: string;
  postedAt: number;
  copiedBy: string[];
}

export interface Bank {
  cash: number;
  startCash: number;
  rate: number;
  insuredLimit: number;
  message: string;
  credibility: number; // 0..1
  brakeOn: boolean;
  failed: boolean;
}

export interface ArchilTelemetry {
  mode: "live" | "fallback";
  diskId: string;
  branch: string;
  lastCheckpoint: string;
  sandboxesKilled: number;
  decisionsLost: number;
  lastFuturesMedianMs?: number;
  lastFuturesP95Ms?: number;
}

export interface World {
  tick: number;
  seed: number;
  runId: string;
  phase: "idle" | "panic" | "tracing" | "futures" | "defending" | "saved" | "rewinding" | "dead";
  bank: Bank;
  depositors: Depositor[];
  posts: Post[];
  safety: boolean;
  archil: ArchilTelemetry;
}

export interface Event {
  tick: number;
  kind:
    | "withdrawal"
    | "post"
    | "spike"
    | "trace"
    | "trust"
    | "futures_start"
    | "future_done"
    | "futures_complete"
    | "blocked"
    | "recall"
    | "brake"
    | "archil_diff"
    | "archil_kill"
    | "rewind"
    | "bank_failed";
  data: Record<string, unknown>;
}

// WebSocket messages
export type ServerMsg =
  | { t: "state"; world: World }
  | { t: "event"; event: Event }
  | { t: "you"; id: string }
  | { t: "notice"; text: string }; // short message for one phone (rate limited, bank full, ...)

export type PhoneMsg =
  | { t: "join"; name: string; hasPass: boolean; token?: string } // token: stable per phone, so reconnects reuse the same depositor
  | { t: "withdraw" }
  | { t: "headline"; text: string };

export type OpMsg =
  | { t: "shock"; text?: string }
  | { t: "run_futures" }
  | { t: "trigger_blocked" }
  | { t: "apply_defense" }
  | { t: "show_diff" }
  | { t: "kill_sandbox" }
  | { t: "rewind"; safetyOn: boolean }
  | { t: "reset"; seed?: number };
