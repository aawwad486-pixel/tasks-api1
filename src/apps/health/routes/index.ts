import { Router } from "express";
import { sendSuccess } from "@/shared/utils/response";

const startedAt = new Date();

// GET /health: the Docker healthcheck calls this. 200 means the process is up and serving requests.
export const healthRouter = Router();

healthRouter.get("/", (_req, res) => {
  sendSuccess(res, {
    status: "ok",
    uptimeSeconds: Math.round(process.uptime()),
    startedAt: startedAt.toISOString(),
    timestamp: new Date().toISOString(),
  });
});
