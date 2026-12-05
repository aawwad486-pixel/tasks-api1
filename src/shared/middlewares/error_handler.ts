import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { logger } from "@/core/logger";
import { ErrorCodeEnum, GlobalError } from "@/shared/errors";
import { sendFailure } from "@/shared/utils/response";

export function notFound(_req: Request, res: Response): void {
  sendFailure(res, ErrorCodeEnum.ROUTE_NOT_FOUND, 404);
}

function isJsonSyntaxError(err: unknown): boolean {
  return (
    err instanceof SyntaxError &&
    (err as SyntaxError & { type?: string }).type === "entity.parse.failed"
  );
}

// Errors from Express, the router and body-parser carry a 4xx `status` (http-errors): a body over the
// limit (413), an unsupported charset (415), a path that cannot be decoded (400). They are client errors.
function clientStatusOf(err: unknown): number | undefined {
  if (typeof err !== "object" || err === null) return undefined;
  const { status, statusCode } = err as { status?: unknown; statusCode?: unknown };
  const value = typeof status === "number" ? status : statusCode;
  return typeof value === "number" && value >= 400 && value < 500 ? value : undefined;
}

function codeForStatus(status: number): ErrorCodeEnum {
  if (status === 413) return ErrorCodeEnum.PAYLOAD_TOO_LARGE;
  if (status === 415) return ErrorCodeEnum.UNSUPPORTED_MEDIA_TYPE;
  return ErrorCodeEnum.BAD_REQUEST;
}

// Express 5 sends rejected promises here too, so handlers can simply throw.
export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof GlobalError) {
    sendFailure(res, err.code, err.status, err.details);
    return;
  }
  if (err instanceof ZodError) {
    const details = err.issues.map((i) => ({ path: i.path.join("."), message: i.message }));
    sendFailure(res, ErrorCodeEnum.VALIDATION_FAILED, 400, details);
    return;
  }
  if (isJsonSyntaxError(err)) {
    sendFailure(res, ErrorCodeEnum.INVALID_JSON, 400);
    return;
  }
  const clientStatus = clientStatusOf(err);
  if (clientStatus !== undefined) {
    sendFailure(res, codeForStatus(clientStatus), clientStatus);
    return;
  }
  logger.error("unhandled error", {
    requestId: res.locals.requestId as string,
    method: req.method,
    path: req.path,
    error: err instanceof Error ? err.message : String(err),
  });
  sendFailure(res, ErrorCodeEnum.INTERNAL_ERROR, 500);
}
