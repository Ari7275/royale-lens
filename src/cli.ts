import { ClashRoyaleClient } from "./api/client.js";
import { loadConfig } from "./config.js";
import { buildCoachContext } from "./context/coach-context.js";
import { closeDb } from "./db/client.js";
import { finishSyncRun, startSyncRun } from "./db/repos/sync-runs.js";
import { syncBattles } from "./sync/battles.js";
import { syncCards } from "./sync/cards.js";
import { syncContext } from "./sync/context.js";
import { syncMeta } from "./sync/meta.js";
import { syncPlayer } from "./sync/player.js";

async function main(): Promise<void> {
  const command = process.argv[2] ?? "sync";
  const config = loadConfig();
  const client = new ClashRoyaleClient({
    baseUrl: config.CR_API_BASE_URL,
    token: config.CR_API_TOKEN,
  });

  try {
    switch (command) {
      case "sync": {
        const syncRunId = await startSyncRun("full", config.CR_PLAYER_TAG);
        try {
          await syncPlayer(client, config, { syncRunId });
          const battles = await syncBattles(client, config, { syncRunId });
          await syncCards(client, { syncRunId });
          await syncContext(client, config, { syncRunId });
          const meta = await syncMeta(client, config, { syncRunId });
          await buildCoachContext({ syncRunId });
          await finishSyncRun(syncRunId, {
            status: "success",
            stats: {
              battleCount: battles.battleCount,
              metaSampleSize: meta.derived.sampleSizeFetched,
            },
          });
        } catch (error) {
          await finishSyncRun(syncRunId, {
            status: "error",
            errorMessage: error instanceof Error ? error.message : String(error),
          });
          throw error;
        }
        break;
      }
      case "sync:player":
        await syncPlayer(client, config);
        break;
      case "sync:battles":
        await syncBattles(client, config);
        break;
      case "sync:cards":
        await syncCards(client);
        break;
      case "sync:context":
        await syncContext(client, config);
        break;
      case "sync:meta":
        await syncMeta(client, config);
        break;
      case "build:context":
        await buildCoachContext();
        break;
      default:
        console.error(`Unknown command: ${command}`);
        console.error(
          "Available: sync | sync:player | sync:battles | sync:cards | sync:context | sync:meta | build:context",
        );
        process.exitCode = 1;
        return;
    }

    console.log("Done.");
  } finally {
    await closeDb();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
