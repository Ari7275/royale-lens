import { ClashRoyaleClient } from "./api/client.js";
import { loadConfig } from "./config.js";
import { buildCoachContext } from "./context/coach-context.js";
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

  switch (command) {
    case "sync":
      await syncPlayer(client, config);
      await syncBattles(client, config);
      await syncCards(client);
      await syncContext(client, config);
      await syncMeta(client, config);
      await buildCoachContext();
      break;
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
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
