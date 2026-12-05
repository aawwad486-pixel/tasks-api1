import express from "express";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "@/app";
import { errorHandler } from "@/shared/middlewares/error_handler";
import { requestId } from "@/shared/middlewares/request_id";

describe("error handler", () => {
  it("answers 404 ROUTE_NOT_FOUND for an unknown route", async () => {
    const res = await request(createApp()).get("/nope");

    expect(res.status).toBe(404);
    expect(res.body).toMatchObject({
      state: false,
      message: "failed",
      data: {
        errorCode: 1002,
        arMessage: "المسار غير موجود",
        enMessage: "The route was not found",
      },
    });
  });

  it("hides the details of an unexpected error behind a 500", async () => {
    const app = express();
    app.use(requestId);
    app.get("/boom", () => {
      throw new Error("database password is hunter2");
    });
    app.use(errorHandler);

    const res = await request(app).get("/boom");

    expect(res.status).toBe(500);
    expect(res.body.data.errorCode).toBe(1999);
    expect(JSON.stringify(res.body)).not.toContain("hunter2");
  });

  it("answers a body over 100 KB with 413 PAYLOAD_TOO_LARGE, not a 500", async () => {
    const res = await request(createApp())
      .post("/api/v1/tasks")
      .set("content-type", "application/json")
      .send(JSON.stringify({ title: "big", description: "x".repeat(150_000) }));

    expect(res.status).toBe(413);
    expect(res.body.data).toMatchObject({
      errorCode: 1005,
      enMessage: "The request body is too large (limit: 100 KB)",
    });
  });

  it("answers an unsupported charset with 415 UNSUPPORTED_MEDIA_TYPE", async () => {
    const res = await request(createApp())
      .post("/api/v1/tasks")
      .set("content-type", "application/json; charset=latin9")
      .send('{"title":"x"}');

    expect(res.status).toBe(415);
    expect(res.body.data.errorCode).toBe(1006);
  });

  it("answers a body that is not JSON with 415 UNSUPPORTED_MEDIA_TYPE", async () => {
    const res = await request(createApp())
      .post("/api/v1/tasks")
      .set("content-type", "text/plain")
      .send("title=hello");

    expect(res.status).toBe(415);
    expect(res.body.data.errorCode).toBe(1006);
  });

  it("answers a form-encoded PATCH body with 415 too", async () => {
    const res = await request(createApp())
      .patch("/api/v1/tasks/00000000-0000-4000-8000-000000000000")
      .type("form")
      .send({ done: "true" });

    expect(res.status).toBe(415);
  });

  it("answers a path that cannot be decoded with 400 BAD_REQUEST", async () => {
    const res = await request(createApp()).get("/api/v1/tasks/%ZZ");

    expect(res.status).toBe(400);
    expect(res.body.data).toMatchObject({ errorCode: 1007, arMessage: "الطلب غير صحيح" });
  });

  it("answers a POST with no body as a validation error on title", async () => {
    const res = await request(createApp()).post("/api/v1/tasks");

    expect(res.status).toBe(400);
    expect(res.body.data.errorCode).toBe(1000);
    expect(res.body.data.details[0].path).toBe("title");
  });

  it("handles a rejected promise from an async handler (Express 5)", async () => {
    const app = express();
    app.use(requestId);
    app.get("/async", async () => {
      await Promise.resolve();
      // eslint-disable-next-line @typescript-eslint/only-throw-error -- the test needs a non-Error value
      throw "not an Error object";
    });
    app.use(errorHandler);

    const res = await request(app).get("/async");

    expect(res.status).toBe(500);
    expect(res.body.data.errorCode).toBe(1999);
    expect(res.body.data.requestId).toBe(res.headers["x-request-id"]);
  });
});

describe("request id", () => {
  it("keeps a safe X-Request-Id from the caller", async () => {
    const res = await request(createApp()).get("/nope").set("X-Request-Id", "abc-123");

    expect(res.headers["x-request-id"]).toBe("abc-123");
    expect(res.body.data.requestId).toBe("abc-123");
  });

  it("replaces an unsafe X-Request-Id with a new UUID", async () => {
    const res = await request(createApp())
      .get("/nope")
      .set("X-Request-Id", "<script>alert(1)</script>");

    expect(res.headers["x-request-id"]).toMatch(/^[0-9a-f-]{36}$/);
  });
});
