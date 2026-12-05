import express, { type Express } from "express";
import { rateLimit } from "express-rate-limit";
import helmet from "helmet";
import { healthRouter } from "@/apps/health/routes";
import { createTasksRouter } from "@/apps/v1/tasks/routes";
import { TaskService } from "@/apps/v1/tasks/services";
import { config } from "@/core/config";
import { logger } from "@/core/logger";
import { ErrorCodeEnum } from "@/shared/errors";
import { errorHandler, notFound } from "@/shared/middlewares/error_handler";
import { requestId } from "@/shared/middlewares/request_id";
import { requireJsonBody } from "@/shared/middlewares/require_json";
import { requestLogger } from "@/shared/middlewares/request_logger";
import { sendFailure } from "@/shared/utils/response";

type TAppOptions = {
  taskService?: TaskService;
  rateLimitPerMinute?: number;
  trustProxy?: number;
};

export function createApp(options: TAppOptions = {}): Express {
  const app = express();

  app.disable("x-powered-by");
  // Behind N proxies, req.ip (and so the rate limit) uses the real client IP from X-Forwarded-For.
  const proxies = options.trustProxy ?? config.TRUST_PROXY;
  app.set("trust proxy", proxies > 0 ? proxies : false);
  app.use(helmet());
  app.use(requestId);
  app.use(requestLogger);
  app.use(requireJsonBody);
  app.use(express.json({ limit: "100kb" }));

  app.use("/health", healthRouter);

  if (proxies === 0) {
    // express-rate-limit reports this case with console.error and a stack trace, which breaks the JSON log.
    // Its check is turned off below; this writes one JSON warning instead, the first time it happens.
    let warned = false;
    app.use("/api", (req, _res, next) => {
      if (!warned && req.headers["x-forwarded-for"] !== undefined) {
        warned = true;
        logger.warn(
          "X-Forwarded-For received while TRUST_PROXY is 0: the rate limit counts the connecting IP. " +
            "Behind a reverse proxy, set TRUST_PROXY to the number of proxies.",
        );
      }
      next();
    });
  }

  app.use(
    "/api",
    rateLimit({
      windowMs: 60_000,
      limit: options.rateLimitPerMinute ?? config.RATE_LIMIT_PER_MINUTE,
      standardHeaders: "draft-8",
      legacyHeaders: false,
      handler: (_req, res) => sendFailure(res, ErrorCodeEnum.TOO_MANY_REQUESTS, 429),
      validate: { xForwardedForHeader: false },
    }),
  );
  app.use("/api/v1/tasks", createTasksRouter(options.taskService ?? new TaskService()));

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
