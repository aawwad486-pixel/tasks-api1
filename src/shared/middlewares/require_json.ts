import type { NextFunction, Request, Response } from "express";
import { ErrorCodeEnum } from "@/shared/errors";
import { sendFailure } from "@/shared/utils/response";

const METHODS_WITH_BODY = new Set(["POST", "PUT", "PATCH"]);

function hasBody(req: Request): boolean {
  const length = req.headers["content-length"];
  return req.headers["transfer-encoding"] !== undefined || (length !== undefined && length !== "0");
}

// The API reads JSON only. A body of another type (text, form data) is answered with 415, so it is never
// read as an empty body. A request with no body goes on to the normal validation.
export function requireJsonBody(req: Request, res: Response, next: NextFunction): void {
  if (METHODS_WITH_BODY.has(req.method) && hasBody(req) && !req.is("application/json")) {
    sendFailure(res, ErrorCodeEnum.UNSUPPORTED_MEDIA_TYPE, 415);
    return;
  }
  next();
}
