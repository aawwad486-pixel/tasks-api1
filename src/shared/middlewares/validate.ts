import type { NextFunction, Request, Response } from "express";
import type { ZodType } from "zod";

type TSource = "body" | "query" | "params";

// Parse one part of the request with a zod schema. The parsed value goes to res.locals.input[source]
// (Express 5 does not allow writes to req.query). A ZodError goes to the error handler as a 400.
export function validate(source: TSource, schema: ZodType) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const parsed = schema.parse(req[source] ?? {});
    const input = (res.locals.input as Record<string, unknown> | undefined) ?? {};
    input[source] = parsed;
    res.locals.input = input;
    next();
  };
}

export function inputOf<T>(res: Response, source: TSource): T {
  return (res.locals.input as Record<TSource, T>)[source];
}
