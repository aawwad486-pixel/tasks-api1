import { createApp } from "@/app";
import { config } from "@/core/config";
import { logger } from "@/core/logger";

const app = createApp();

const server = app.listen(config.PORT, () => {
  logger.info("server started", { port: config.PORT, env: config.NODE_ENV });
});

// `docker stop` sends SIGTERM: finish the open requests, then exit. Force the exit after 8 s, before
// Docker's default 10 s grace period ends with SIGKILL, so the exit is always logged.
function shutdown(signal: string): void {
  logger.info("shutdown started", { signal });
  server.close((err) => {
    if (err) {
      logger.error("shutdown failed", { error: err.message });
      process.exit(1);
    }
    logger.info("shutdown complete");
    process.exit(0);
  });
  setTimeout(() => {
    logger.error("shutdown timed out, forcing exit");
    process.exit(1);
  }, 8_000).unref();
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
