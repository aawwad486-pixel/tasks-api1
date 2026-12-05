import type { Response } from "express";
import { type ErrorCodeEnum, messagesFor } from "@/shared/errors";

// One response envelope for every endpoint.
// Success: { state: true, message: "success", data }
// Failure: { state: false, message: "failed", data: { arMessage, enMessage, errorCode, details, requestId } }

export function sendSuccess<T>(res: Response, data: T, status = 200): void {
  res.status(status).json({ state: true, message: "success", data });
}

export function sendFailure(
  res: Response,
  code: ErrorCodeEnum,
  status: number,
  details: unknown = null,
): void {
  const { ar, en } = messagesFor(code);
  res.status(status).json({
    state: false,
    message: "failed",
    data: {
      arMessage: ar,
      enMessage: en,
      errorCode: code,
      details,
      requestId: (res.locals.requestId as string | undefined) ?? null,
    },
  });
}
