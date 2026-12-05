import winston from "winston";
import { config } from "@/core/config";

// JSON lines on stdout: Docker collects them with `docker compose logs`.
export const logger = winston.createLogger({
  level: config.LOG_LEVEL,
  silent: config.NODE_ENV === "test",
  format: winston.format.combine(winston.format.timestamp(), winston.format.json()),
  defaultMeta: { service: "tasks-api" },
  transports: [new winston.transports.Console()],
});
