import { describe, it, expect, vi } from "vitest";
import request from "supertest";
// @ts-expect-error Preview server is a standalone Node.js module.
import { createPreviewServer } from "../scripts/preview-server.mjs";
const config = {
  PORT: "8787",
  BACKEND_ACCESS_TOKEN: "private-preview-pairing-test-token",
  GEMINI_API_KEY: "provider-secret-must-stay-on-server",
  ALLOWED_ORIGINS: "http://localhost:8081",
};
const headers = {
  Host: "localhost:8081",
  Origin: "http://localhost:8081",
  "X-Vedha-Local-Pair": "1",
  "Sec-Fetch-Site": "same-origin",
};
function setup() {
  const readConfig = vi.fn().mockResolvedValue(config);
  const fetchBackend = vi
    .fn()
    .mockResolvedValue(
      new Response(JSON.stringify({ ready: true }), { status: 200 }),
    );
  return {
    readConfig,
    fetchBackend,
    server: createPreviewServer({ readConfig, fetchBackend }),
  };
}
describe("local preview pairing boundary", () => {
  it("pairs the same-origin loopback browser without exposing the provider key", async () => {
    const { server, fetchBackend } = setup();
    const r = await request(server).post("/__local/pair").set(headers);
    expect(r.status).toBe(200);
    expect(r.body).toEqual({
      url: "http://localhost:8787",
      token: config.BACKEND_ACCESS_TOKEN,
      ready: true,
    });
    expect(r.text).not.toContain(config.GEMINI_API_KEY);
    expect(r.headers["cache-control"]).toBe("no-store");
    expect(fetchBackend).toHaveBeenCalledTimes(1);
  });
  it("blocks cross-origin, rebound hosts, and requests without the custom header", async () => {
    const { server, readConfig } = setup();
    for (const patch of [
      { Origin: "https://evil.example" },
      { Host: "evil.example:8081", Origin: "http://evil.example:8081" },
      { "Sec-Fetch-Site": "cross-site" },
      { "X-Vedha-Local-Pair": "" },
    ]) {
      const r = await request(server)
        .post("/__local/pair")
        .set({ ...headers, ...patch });
      expect(r.status).toBe(403);
      expect(r.text).not.toContain(config.BACKEND_ACCESS_TOKEN);
    }
    expect(readConfig).not.toHaveBeenCalled();
  });
  it("does not return pairing credentials through GET", async () => {
    const { server, readConfig } = setup();
    const r = await request(server).get("/__local/pair").set(headers);
    expect(r.status).toBe(405);
    expect(readConfig).not.toHaveBeenCalled();
  });
  it("returns an actionable offline error without leaking credentials or upstream errors", async () => {
    const { server, fetchBackend } = setup();
    fetchBackend.mockRejectedValue(new Error(config.GEMINI_API_KEY));
    const r = await request(server).post("/__local/pair").set(headers);
    expect(r.status).toBe(503);
    expect(r.body.error).toContain("npm.cmd run backend");
    expect(r.text).not.toContain(config.GEMINI_API_KEY);
    expect(r.text).not.toContain(config.BACKEND_ACCESS_TOKEN);
  });
});
