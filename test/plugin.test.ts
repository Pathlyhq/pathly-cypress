import { describe, expect, it, vi } from "vitest";
import { PathlyCollector, setupPathly, AUDIT_URL } from "../src/plugin.js";
import { journey } from "../src/journey.js";

const def = (name: string) => journey(name).goto("https://shop.example.com").assertText("Thank you").toJSON();

const results = {
  totalPassed: 1,
  totalFailed: 1,
  totalPending: 1,
  totalSkipped: 0,
  runs: [
    {
      spec: { relative: "cypress/e2e/shop.cy.ts" },
      tests: [
        { title: ["shop", "checkout"], state: "passed" },
        { title: ["shop", "contact"], state: "failed" },
      ],
    },
  ],
};

function collect(c: PathlyCollector) {
  c.record({ spec: "cypress/e2e/shop.cy.ts", title: ["shop", "checkout"], journey: def("Checkout") });
  c.record({ spec: "cypress/e2e/shop.cy.ts", title: ["shop", "contact"], journey: def("Contact form") });
}

describe("plugin", () => {
  it("prints the local summary and the audit link without a key", async () => {
    const log = vi.fn();
    const fetch = vi.fn();
    const c = new PathlyCollector({ env: {}, log, fetch });
    collect(c);
    await c.afterRun(results);
    const out = log.mock.calls[0][0] as string;
    expect(out).toContain("1 passed, 1 failed, 0 flaky, 1 skipped");
    expect(out).toContain("ok   Checkout");
    expect(out).toContain("FAIL Contact form");
    expect(out).toContain(AUDIT_URL);
    expect(AUDIT_URL).toBe("https://pathlyhq.com/en?utm_source=npm&utm_medium=cypress");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("calls nothing with a key until creation is asked", async () => {
    const log = vi.fn();
    const fetch = vi.fn();
    const c = new PathlyCollector({ env: { PATHLY_API_KEY: "k" }, log, fetch });
    collect(c);
    await c.afterRun(results);
    expect(fetch).not.toHaveBeenCalled();
    expect(log.mock.calls[0][0]).toContain("PATHLY_CREATE_SCENARIOS=1");
  });

  it("creates only the passing journeys when asked", async () => {
    const log = vi.fn();
    const bodies: any[] = [];
    const fetch = vi.fn(async (_u: string, init: any) => {
      if (init.method === "GET") return { ok: true, status: 200, json: async () => ({ items: [], nextCursor: null }) };
      bodies.push(JSON.parse(init.body));
      return { ok: true, status: 201, json: async () => ({ id: "scn_7" }) };
    });
    const c = new PathlyCollector({ env: { PATHLY_API_KEY: "k", PATHLY_CREATE_SCENARIOS: "true" }, log, fetch });
    collect(c);
    await c.afterRun(results);
    expect(bodies).toHaveLength(1);
    expect(bodies[0]).toMatchObject({ name: "Checkout", type: "browser", tags: ["cypress"] });
    expect(log.mock.calls[0][0]).toContain("created  Checkout (scn_7)");
  });

  it("ignores invalid task payloads and survives a run without results", async () => {
    const log = vi.fn();
    const c = new PathlyCollector({ env: {}, log });
    expect(c.record({ spec: "a", title: ["t"], journey: { name: "x", steps: [] } })).toBeNull();
    expect(c.record(undefined)).toBeNull();
    expect(c.declared).toHaveLength(0);
    await c.afterRun(undefined);
    expect(log.mock.calls[0][0]).toContain("0 passed");
  });

  it("registers the task and the after:run handler", async () => {
    const handlers: Record<string, any> = {};
    const on = (event: string, h: any) => (handlers[event] = h);
    const config = { projectRoot: "/x" };
    expect(setupPathly(on, config, { env: {}, log: () => {} })).toBe(config);
    expect(typeof handlers.task["pathly:journey"]).toBe("function");
    expect(handlers.task["pathly:journey"]({})).toBeNull();
    await handlers["after:run"](results);
  });
});
