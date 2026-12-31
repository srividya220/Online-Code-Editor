
import dns from "node:dns";

// Use reliable public DNS servers for MongoDB Atlas SRV lookups.
dns.setServers(["8.8.8.8", "1.1.1.1"]);

import { createApp } from "./app";
import { connectDatabase, disconnectDatabase } from "./config/database";
import { env, validateRuntimeEnv } from "./config/env";

async function bootstrap(): Promise<void> {
  validateRuntimeEnv();
  await connectDatabase();

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    console.log(
      `[server] CodeSpace API listening on http://localhost:${env.PORT} (${env.NODE_ENV})`
    );
    console.log(`[server] Allowed CORS origins: ${env.FRONTEND_URLS.join(", ")}`);
    if (!env.JUDGE0_API_URL) {
      console.warn(
        "[server] Warning: JUDGE0_API_URL is not set. Code execution will return 503 until Judge0 is configured."
      );
    }
  });

  const shutdown = async (signal: string) => {
    console.log(`[server] Received ${signal}. Shutting down gracefully...`);
    server.close(async () => {
      try {
        await disconnectDatabase();
        console.log("[server] Shutdown complete.");
        process.exit(0);
      } catch (err) {
        console.error("[server] Error during shutdown:", err);
        process.exit(1);
      }
    });
  };

  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("SIGTERM", () => void shutdown("SIGTERM"));
}

bootstrap().catch((err) => {
  console.error("[server] Failed to start:", err);
  process.exit(1);
});
