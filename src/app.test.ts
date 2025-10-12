import { describe, it, expect } from "vitest";
import request from "supertest";
import { app } from "./app.js";

describe("Smoke tests", () => {
  it("GET /health → returns ok: true", async () => {
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
  });

  it("GET /funds → returns array", async () => {
    const res = await request(app).get("/funds");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });
});
