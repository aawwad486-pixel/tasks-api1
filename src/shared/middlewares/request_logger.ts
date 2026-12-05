import type { NextFunction, Request, Response } from "express";
import { logger } from "@/core/logger";

// One JSON log line per request, written when the response is sent: method, path (no query string),
// status, duration and the request id. /health is logged at debug level only, because the Docker
// healthcheck calls it every 15 seconds.
export function requestLogger(req: Request, res: Response, next: NextFunction): void {
  const started = process.hrtime.bigint();
  res.on("finish", () => {
    const path = req.originalUrl.split("?")[0] ?? req.originalUrl;
    const entry = {
      requestId: res.locals.requestId as string | undefined,
      method: req.method,
      path,
      status: res.statusCode,
      durationMs: Number(process.hrtime.bigint() - started) / 1e6,
    };
    if (path === "/health") logger.debug("request", entry);
    else logger.info("request", entry);
  });
  next();
}
