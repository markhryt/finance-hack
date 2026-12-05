// "You can't kill the bodyguard": RUN's decision worker is a real Archil
// sandbox with the bank disk mounted (subdirectory worker/). Every RUN decision
// is appended to worker/decisions.jsonl through that sandbox. The kill test
// really stops + deletes it, boots a replacement on the same disk, and counts
// the decisions from inside the new sandbox: decisionsLost is measured, not assumed.
import { archil, cfg, disk, now, ms, log, SESSION } from "./config.ts";

const MOUNT = "/mnt/archil";
const LOG = `${MOUNT}/decisions.jsonl`;

export class Worker {
  private sb: any = null;
  private booting: Promise<any> | null = null;
  private n = 0;
  recorded = 0;
  killed = 0;

  get name(): string {
    return this.sb?.name ?? "";
  }

  private async boot() {
    const d = await disk();
    if (!(await d.objectExists("worker/decisions.jsonl").catch(() => false))) await d.putObject("worker/decisions.jsonl", "");
    const name = `run-worker-${SESSION}-${++this.n}`;
    const t = now();
    const sb: any = await archil.createSandbox({
      name,
      mounts: [{ disk: cfg.diskId, path: MOUNT, subdirectory: "worker", queueMs: 30000 }],
      idleTtlSeconds: 300,
      onTimeout: "delete", // Free plan: never leave sandboxes running
      labels: { app: "run", role: "worker" },
    });
    sb.name ??= name;
    log(`worker ${name} up in ${ms(t)} ms`);
    return sb;
  }

  /** Start the worker if it isn't running. Safe to call repeatedly. */
  ensure(): Promise<any> {
    if (this.sb) return Promise.resolve(this.sb);
    this.booting ??= this.boot()
      .then((sb) => (this.sb = sb))
      .finally(() => (this.booting = null));
    return this.booting;
  }

  /** Append one decision through the worker sandbox (durable on the Archil disk before it returns). */
  async record(decision: Record<string, unknown>) {
    const sb = await this.ensure();
    const line = Buffer.from(JSON.stringify({ ...decision, at: new Date().toISOString(), by: this.name }) + "\n").toString("base64");
    const r = await sb.exec(`echo ${line} | base64 -d >> ${LOG} && sync && wc -l < ${LOG}`);
    if ((r.exitCode ?? 0) !== 0) throw new Error(`record failed: ${r.stderr}`);
    this.recorded = Number(r.stdout.trim()) || this.recorded + 1;
  }

  /** Kill the running worker for real and bring up a replacement on the same disk. */
  async kill() {
    const old = await this.ensure();
    const oldName = this.name;
    const expected = this.recorded;
    const t = now();
    this.sb = null;
    // Stop the old one and boot the replacement at the same time; the new mount
    // waits (queueMs) for the old one to release the disk.
    const stopping = old.stop().then(() => old.delete()).catch((e: unknown) => log("old worker cleanup:", String(e).slice(0, 200)));
    const sb = await this.ensure();
    const r = await sb.exec(`wc -l < ${LOG}`);
    const recoveryMs = ms(t);
    await stopping;
    const onDisk = Number(String(r.stdout).trim()) || 0;
    this.killed++;
    log(`kill: ${oldName} → ${this.name}, ${onDisk}/${expected} decisions on disk, ${recoveryMs} ms`);
    return { killedSandbox: oldName, newSandbox: this.name, decisionsOnDisk: onDisk, decisionsLost: Math.max(0, expected - onDisk), recoveryMs };
  }

  /** Clean up (harness / shutdown). */
  async stop() {
    const sb = this.sb;
    this.sb = null;
    if (sb) await sb.stop().then(() => sb.delete()).catch(() => {});
  }
}
