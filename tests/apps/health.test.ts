import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "@/app";

describe("GET /health", () => {
  it("returns 200 with status ok", async () => {
    const res = await request(createApp()).get("/health");

    expect(res.status).toBe(200);
    expect(res.body.state).toBe(true);
    expect(res.body.data.status).toBe("ok");
    expect(typeof res.body.data.uptimeSeconds).toBe("number");
    expect(Date.parse(res.body.data.timestamp)).not.toBeNaN();
  });

  it("is not rate limited (the healthcheck calls it often)", async () => {
    const app = createApp({ rateLimitPerMinute: 1 });
    for (let i = 0; i < 3; i++) {
      expect((await request(app).get("/health")).status).toBe(200);
    }
  });

  it("sends the security headers from helmet and hides x-powered-by", async () => {
    const res = await request(createApp()).get("/health");

    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["x-powered-by"]).toBeUndefined();
  });
});
