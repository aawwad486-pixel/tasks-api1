import request from "supertest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "@/app";
import { TaskService } from "@/apps/v1/tasks/services";
import { logger } from "@/core/logger";

const BASE = "/api/v1/tasks";
const MISSING_ID = "00000000-0000-4000-8000-000000000000";

let app: ReturnType<typeof createApp>;

beforeEach(() => {
  app = createApp({ taskService: new TaskService() });
});

afterEach(() => {
  vi.restoreAllMocks();
});

async function createTask(body: Record<string, unknown>) {
  const res = await request(app).post(BASE).send(body);
  expect(res.status).toBe(201);
  return res.body.data as { id: string; title: string; done: boolean; updatedAt: string };
}

describe("POST /api/v1/tasks", () => {
  it("creates a task with trimmed text and done=false", async () => {
    const res = await request(app)
      .post(BASE)
      .send({ title: "  Write the Dockerfile  ", description: " multi-stage " });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      state: true,
      message: "success",
      data: { title: "Write the Dockerfile", description: "multi-stage", done: false },
    });
    expect(res.body.data.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(res.body.data.createdAt).toBe(res.body.data.updatedAt);
  });

  it("stores null when there is no description", async () => {
    const task = await createTask({ title: "No description" });
    const res = await request(app).get(`${BASE}/${task.id}`);

    expect(res.body.data.description).toBeNull();
  });

  it.each([
    [{}, "title"],
    [{ title: "" }, "title"],
    [{ title: "   " }, "title"],
    [{ title: "x".repeat(201) }, "title"],
    [{ title: "ok", description: "x".repeat(2001) }, "description"],
    [{ title: 42 }, "title"],
  ])("rejects %j with a 400 on %s", async (body, field) => {
    const res = await request(app).post(BASE).send(body);

    expect(res.status).toBe(400);
    expect(res.body.state).toBe(false);
    expect(res.body.data.errorCode).toBe(1000);
    expect(res.body.data.arMessage).toBe("البيانات المرسلة غير صحيحة");
    expect(res.body.data.enMessage).toBe("The request data is not valid");
    expect(res.body.data.details[0].path).toBe(field);
  });

  it("rejects unknown fields (no mass assignment of id or done)", async () => {
    const res = await request(app).post(BASE).send({ title: "ok", done: true, id: MISSING_ID });

    expect(res.status).toBe(400);
    expect(res.body.data.errorCode).toBe(1000);
  });

  it("answers broken JSON with a 400 INVALID_JSON", async () => {
    const res = await request(app)
      .post(BASE)
      .set("content-type", "application/json")
      .send('{"title": ');

    expect(res.status).toBe(400);
    expect(res.body.data.errorCode).toBe(1003);
  });
});

describe("GET /api/v1/tasks", () => {
  it("returns an empty page when there are no tasks", async () => {
    const res = await request(app).get(BASE);

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({
      items: [],
      pageInfo: { page: 1, limit: 20, total: 0, totalPages: 0 },
    });
  });

  it("lists newest first and paginates", async () => {
    for (const title of ["one", "two", "three"]) await createTask({ title });

    const page1 = await request(app).get(`${BASE}?limit=2&page=1`);
    const page2 = await request(app).get(`${BASE}?limit=2&page=2`);

    expect(page1.body.data.items.map((t: { title: string }) => t.title)).toEqual(["three", "two"]);
    expect(page1.body.data.pageInfo).toEqual({ page: 1, limit: 2, total: 3, totalPages: 2 });
    expect(page2.body.data.items.map((t: { title: string }) => t.title)).toEqual(["one"]);
  });

  it("filters by done", async () => {
    const a = await createTask({ title: "a" });
    await createTask({ title: "b" });
    await request(app).patch(`${BASE}/${a.id}`).send({ done: true });

    const done = await request(app).get(`${BASE}?done=true`);
    const open = await request(app).get(`${BASE}?done=false`);

    expect(done.body.data.items.map((t: { title: string }) => t.title)).toEqual(["a"]);
    expect(open.body.data.items.map((t: { title: string }) => t.title)).toEqual(["b"]);
  });

  it.each(["page=0", "limit=0", "limit=101", "done=yes", "page=abc", "sort=title"])(
    "rejects the query %s",
    async (qs) => {
      const res = await request(app).get(`${BASE}?${qs}`);

      expect(res.status).toBe(400);
      expect(res.body.data.errorCode).toBe(1000);
    },
  );
});

describe("GET /api/v1/tasks/:id", () => {
  it("returns the task", async () => {
    const task = await createTask({ title: "find me" });
    const res = await request(app).get(`${BASE}/${task.id}`);

    expect(res.status).toBe(200);
    expect(res.body.data.title).toBe("find me");
  });

  it("returns 404 TASK_NOT_FOUND for an unknown id", async () => {
    const res = await request(app).get(`${BASE}/${MISSING_ID}`);

    expect(res.status).toBe(404);
    expect(res.body.data).toMatchObject({
      errorCode: 1001,
      arMessage: "المهمة غير موجودة",
      enMessage: "The task was not found",
      details: { id: MISSING_ID },
    });
  });

  it("returns 400 for an id that is not a UUID", async () => {
    const res = await request(app).get(`${BASE}/not-a-uuid`);

    expect(res.status).toBe(400);
    expect(res.body.data.details[0].path).toBe("id");
  });
});

describe("PATCH /api/v1/tasks/:id", () => {
  it("updates only the fields sent and moves updatedAt", async () => {
    let tick = 0;
    const clock = () => new Date(Date.UTC(2026, 9, 31, 10, 0, tick++));
    app = createApp({ taskService: new TaskService(clock) });
    const task = await createTask({ title: "old", description: "keep me" });

    const res = await request(app).patch(`${BASE}/${task.id}`).send({ done: true });

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ title: "old", description: "keep me", done: true });
    expect(res.body.data.updatedAt).not.toBe(task.updatedAt);
  });

  it("changes the title and clears the description with null", async () => {
    const task = await createTask({ title: "old", description: "remove me" });

    const res = await request(app)
      .patch(`${BASE}/${task.id}`)
      .send({ title: "new", description: null });

    expect(res.body.data).toMatchObject({ title: "new", description: null, done: false });
  });

  it("rejects an empty body", async () => {
    const task = await createTask({ title: "x" });
    const res = await request(app).patch(`${BASE}/${task.id}`).send({});

    expect(res.status).toBe(400);
    expect(res.body.data.details[0].message).toBe("Send at least one field to update");
  });

  it("rejects done as a string", async () => {
    const task = await createTask({ title: "x" });
    const res = await request(app).patch(`${BASE}/${task.id}`).send({ done: "true" });

    expect(res.status).toBe(400);
  });

  it("returns 404 for an unknown id", async () => {
    const res = await request(app).patch(`${BASE}/${MISSING_ID}`).send({ done: true });

    expect(res.status).toBe(404);
  });
});

describe("DELETE /api/v1/tasks/:id", () => {
  it("deletes the task, then the id answers 404", async () => {
    const task = await createTask({ title: "bye" });

    const del = await request(app).delete(`${BASE}/${task.id}`);
    const get = await request(app).get(`${BASE}/${task.id}`);

    expect(del.status).toBe(200);
    expect(del.body.data).toEqual({ id: task.id });
    expect(get.status).toBe(404);
  });

  it("returns 404 for an unknown id", async () => {
    const res = await request(app).delete(`${BASE}/${MISSING_ID}`);

    expect(res.status).toBe(404);
  });
});

describe("rate limit on /api", () => {
  it("behind a proxy (TRUST_PROXY=1) counts each client IP from X-Forwarded-For on its own", async () => {
    app = createApp({ rateLimitPerMinute: 1, trustProxy: 1 });

    const a = await request(app).get(BASE).set("X-Forwarded-For", "203.0.113.1");
    const b = await request(app).get(BASE).set("X-Forwarded-For", "203.0.113.2");
    const a2 = await request(app).get(BASE).set("X-Forwarded-For", "203.0.113.1");

    expect([a.status, b.status, a2.status]).toEqual([200, 200, 429]);
  });

  it("without TRUST_PROXY ignores X-Forwarded-For, so a client cannot dodge the limit", async () => {
    app = createApp({ rateLimitPerMinute: 1, trustProxy: 0 });

    const a = await request(app).get(BASE).set("X-Forwarded-For", "203.0.113.1");
    const b = await request(app).get(BASE).set("X-Forwarded-For", "203.0.113.2");

    expect([a.status, b.status]).toEqual([200, 429]);
  });

  it("warns once in the JSON log (not with console.error) when X-Forwarded-For arrives without TRUST_PROXY", async () => {
    const warn = vi.spyOn(logger, "warn");
    const consoleError = vi.spyOn(console, "error");
    app = createApp({ trustProxy: 0 });

    await request(app).get(BASE).set("X-Forwarded-For", "203.0.113.1");
    await request(app).get(BASE).set("X-Forwarded-For", "203.0.113.2");

    expect(warn).toHaveBeenCalledTimes(1);
    expect(consoleError).not.toHaveBeenCalled();
  });

  it("does not warn when TRUST_PROXY is set", async () => {
    const warn = vi.spyOn(logger, "warn");
    app = createApp({ trustProxy: 1 });

    await request(app).get(BASE).set("X-Forwarded-For", "203.0.113.1");

    expect(warn).not.toHaveBeenCalled();
  });

  it("answers 429 TOO_MANY_REQUESTS after the limit", async () => {
    app = createApp({ rateLimitPerMinute: 2 });

    expect((await request(app).get(BASE)).status).toBe(200);
    expect((await request(app).get(BASE)).status).toBe(200);
    const res = await request(app).get(BASE);

    expect(res.status).toBe(429);
    expect(res.body.data.errorCode).toBe(1004);
  });
});
