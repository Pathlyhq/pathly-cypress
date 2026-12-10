/**
 * Cypress plugin (Node side). It only reads the results of your own run:
 * - without an API key, it prints a local summary and the free audit link;
 * - with PATHLY_API_KEY and PATHLY_CREATE_SCENARIOS=1, it turns the passing
 *   journeys declared with cy.pathlyJourney() into browser scenarios through
 *   the public POST /v1/scenarios endpoint.
 *
 *   // cypress.config.ts
 *   setupNodeEvents(on, config) { return setupPathly(on, config); }
 */

import { PathlyApi, createMissingJourneys, resolveApiKey, resolveBaseUrl, type SyncResult } from "./api.js";
import { AUDIT_URL, TASK_NAME, USER_AGENT } from "./constants.js";
import { isJourneyDefinition, type JourneyDefinition } from "./journey.js";
import { formatSummary, isTruthy, type RunCounts } from "./summary.js";

export interface PathlyPluginOptions {
  /** Create the passing journeys as scenarios. Default: PATHLY_CREATE_SCENARIOS. */
  createScenarios?: boolean;
  silent?: boolean;
  /** Injected in tests. */
  env?: Record<string, string | undefined>;
  fetch?: (url: string, init?: Record<string, unknown>) => Promise<any>;
  log?: (text: string) => void;
}

/* Structural subset of the `after:run` results of Cypress. */
interface RunResultsLike {
  totalPassed?: number;
  totalFailed?: number;
  totalPending?: number;
  totalSkipped?: number;
  runs?: Array<{
    spec?: { relative?: string };
    tests?: Array<{ title?: string[]; state?: string }>;
  }>;
}

interface Declared {
  spec: string;
  title: string[];
  def: JourneyDefinition;
}

type On = (event: string, handler: any) => void;

const key = (spec: string, title: string[]) => `${spec}::${title.join(" > ")}`;

export class PathlyCollector {
  readonly declared: Declared[] = [];
  private readonly env: Record<string, string | undefined>;
  private readonly log: (text: string) => void;

  constructor(private readonly options: PathlyPluginOptions = {}) {
    this.env = options.env ?? process.env;
    this.log = options.log ?? ((t) => process.stdout.write(t + "\n"));
  }

  /** Handler of the `pathly:journey` task. Returns null, as Cypress requires. */
  record(payload: unknown): null {
    const p = payload as Partial<Declared> & { journey?: unknown };
    const def = p?.journey ?? p?.def;
    if (p && typeof p.spec === "string" && Array.isArray(p.title) && isJourneyDefinition(def)) {
      this.declared.push({ spec: p.spec, title: p.title.map(String), def });
    }
    return null;
  }

  async afterRun(results: RunResultsLike | undefined): Promise<void> {
    const counts: RunCounts = {
      passed: results?.totalPassed ?? 0,
      failed: results?.totalFailed ?? 0,
      skipped: (results?.totalPending ?? 0) + (results?.totalSkipped ?? 0),
      flaky: 0,
    };
    const states = new Map<string, string>();
    for (const run of results?.runs ?? []) {
      for (const t of run.tests ?? []) {
        states.set(key(run.spec?.relative ?? "", t.title ?? []), t.state ?? "");
      }
    }

    const journeys = new Map<string, { def: JourneyDefinition; passed: boolean }>();
    for (const d of this.declared) {
      const passed = states.get(key(d.spec, d.title)) === "passed";
      const prev = journeys.get(d.def.name);
      journeys.set(d.def.name, { def: d.def, passed: prev ? prev.passed && passed : passed });
    }

    const apiKey = resolveApiKey(this.env);
    const createEnabled = this.options.createScenarios ?? isTruthy(this.env.PATHLY_CREATE_SCENARIOS);
    const list = [...journeys.values()];

    let sync: SyncResult[] | undefined;
    if (apiKey && createEnabled && list.length) {
      const api = new PathlyApi({
        apiKey,
        baseUrl: resolveBaseUrl(this.env),
        userAgent: USER_AGENT,
        fetch: this.options.fetch,
      });
      sync = await createMissingJourneys(
        api,
        list.filter((j) => j.passed).map((j) => j.def),
        "cypress",
      );
    }

    if (this.options.silent) return;
    this.log(
      formatSummary({
        tool: "cypress",
        counts,
        journeys: list.map((j) => ({ name: j.def.name, passed: j.passed })),
        hasKey: !!apiKey,
        createEnabled,
        sync,
        auditUrl: AUDIT_URL,
      }),
    );
  }
}

/**
 * Registers the `pathly:journey` task and the `after:run` handler.
 * Cypress keeps one `after:run` handler: if you have your own, call
 * `collector.afterRun(results)` from it (see README).
 */
export function setupPathly<C>(on: On, config: C, options: PathlyPluginOptions = {}): C {
  const collector = new PathlyCollector(options);
  on("task", { [TASK_NAME]: (payload: unknown) => collector.record(payload) });
  on("after:run", (results: RunResultsLike) => collector.afterRun(results));
  return config;
}

export { AUDIT_URL };
