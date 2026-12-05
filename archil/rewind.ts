// Real Archil rewind: create a new branch from the pre-headline checkpoint
// (disk.createBranch, ~11 ms measured) and read the bank back from that branch.
// The server loads the returned World, flips RUN off and replays the attack.
import type { World } from "../shared/types.ts";
import type { RewindData } from "./contract.ts";
import { cfg, disk, now, ms, sleep, s3Read, log } from "./config.ts";

export async function rewindLive(fromCheckpoint: string, branchName: string): Promise<{ world: World | null; data: RewindData }> {
  const t = now();
  const d = await disk();
  let name = branchName;
  for (let i = 0; ; i++) {
    try {
      await d.createBranch({ name, fromCheckpoint });
      break;
    } catch (e: any) {
      const msg = String(e?.message ?? e);
      if (/already exists/i.test(msg)) name = `${branchName}-${i + 2}`; // names can't be reused
      else if (i >= 20) throw e;
      else await sleep(250); // checkpoint not committed yet
    }
  }
  const branchMs = ms(t);
  let snap = await s3Read("bank/snapshot.json", { branch: name });
  if (snap.status !== 200) snap = await s3Read("bank/snapshot.json", { versionId: fromCheckpoint });
  const world = snap.status === 200 ? (JSON.parse(snap.text) as World) : null;
  log(`rewind: branch ${name} from ${fromCheckpoint} in ${branchMs} ms, state ${world ? `tick ${world.tick}` : "NOT FOUND"} (${ms(t)} ms)`);
  return {
    world,
    data: { diskId: cfg.diskId, branch: name, fromCheckpoint, ms: ms(t), restoredTick: world?.tick ?? -1, mode: "live" },
  };
}
