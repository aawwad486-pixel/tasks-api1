import request from "supertest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "@/app";
import { logger } from "@/core/logger";

afterEach(() => {
  vi.restoreAllMocks();
});

// winston's overloads hide the (message, meta) form from the spy's types; read the calls as plain arrays.
function requestEntries(spy: { mock: { calls: unknown[] } }): Record<string, unknown>[] {
  return (spy.mock.calls as unknown[][])
    .filter((call) => call[0] === "request")
    .map((call) => call[1] as Record<string, unknown>);
}

describe("request logger", () => {
  it("writes one info line per API request with the request id, status and duration", async () => {
    const info = vi.spyOn(logger, "info");

    const res = await request(createApp())
      .get("/api/v1/tasks?limit=5")
      .set("X-Request-Id", "trace-me-1");

    expect(res.status).toBe(200);
    const entries = requestEntries(info);
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({
      requestId: "trace-me-1",
      method: "GET",
      path: "/api/v1/tasks",
      status: 200,
    });
    expect(typeof entries[0]?.durationMs).toBe("number");
  });

  it("logs error responses with their status", async () => {
    const info = vi.spyOn(logger, "info");

    await request(createApp()).get("/api/v1/tasks/00000000-0000-4000-8000-000000000000");

    expect(requestEntries(info)[0]).toMatchObject({ status: 404, method: "GET" });
  });

  it("logs /health at debug level only, so the healthcheck does not fill the log", async () => {
    const info = vi.spyOn(logger, "info");
    const debug = vi.spyOn(logger, "debug");

    await request(createApp()).get("/health");

    expect(requestEntries(info)).toHaveLength(0);
    expect(requestEntries(debug)).toHaveLength(1);
  });
});
