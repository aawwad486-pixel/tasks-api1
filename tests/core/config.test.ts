import { describe, expect, it } from "vitest";
import { loadConfig } from "@/core/config";

describe("loadConfig", () => {
  it("uses the defaults when nothing is set", () => {
    expect(loadConfig({})).toEqual({
      NODE_ENV: "development",
      PORT: 3000,
      LOG_LEVEL: "info",
      RATE_LIMIT_PER_MINUTE: 120,
      TRUST_PROXY: 0,
    });
  });

  it("reads and converts the values", () => {
    const cfg = loadConfig({ NODE_ENV: "production", PORT: "8080", RATE_LIMIT_PER_MINUTE: "30" });

    expect(cfg.PORT).toBe(8080);
    expect(cfg.NODE_ENV).toBe("production");
    expect(cfg.RATE_LIMIT_PER_MINUTE).toBe(30);
  });

  it.each([
    { PORT: "abc" },
    { PORT: "70000" },
    { NODE_ENV: "staging" },
    { LOG_LEVEL: "loud" },
    { TRUST_PROXY: "-1" },
  ])("stops the boot on %j", (env) => {
    expect(() => loadConfig(env)).toThrow(/Invalid environment configuration/);
  });
});
