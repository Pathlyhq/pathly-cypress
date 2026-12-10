import { describe, expect, it } from "vitest";
import { runJourneyWith } from "../src/runner.js";
import { journey } from "../src/journey.js";

function fakeCy() {
  const calls: string[] = [];
  const chain: any = new Proxy(
    {},
    {
      get: (_t, prop: string) => (...args: unknown[]) => {
        calls.push(`${prop}(${args.map((a) => JSON.stringify(a)).join(",")})`);
        return chain;
      },
    },
  );
  return { cy: chain, calls };
}

describe("runJourneyWith", () => {
  it("maps every step to Cypress commands", () => {
    const { cy, calls } = fakeCy();
    runJourneyWith(
      cy,
      journey("j")
        .goto("https://s.example")
        .click("#add")
        .fill("#pwd", "x", { secret: true })
        .select("#size", "M")
        .press("Enter")
        .wait(10)
        .waitFor("#ok", 5000)
        .assertText("Thank you")
        .assertText("Total", "#summary")
        .assertVisible("#done")
        .assertUrl({ includes: "/thank_you", path: "/thank_you" }),
    );
    expect(calls).toEqual([
      'visit("https://s.example")',
      'get("#add")', "first()", "click()",
      'get("#pwd")', "first()", "clear()", 'type("x",{"log":false})',
      'get("#size")', "first()", 'select("M")',
      "focused()", 'type("{enter}")',
      "wait(10)",
      'get("#ok",{"timeout":5000})', "first()", 'should("be.visible")',
      'contains("Thank you",{"matchCase":true})', 'should("be.visible")',
      'contains("#summary","Total",{"matchCase":true})', 'should("be.visible")',
      'get("#done")', "first()", 'should("be.visible")',
      "url()", 'should("include","/thank_you")',
      'location("pathname")', 'should("eq","/thank_you")',
    ]);
  });

  it("uses cy.press for Tab", () => {
    const { cy, calls } = fakeCy();
    runJourneyWith(cy, journey("j").press("Tab"));
    expect(calls).toEqual(['press("Tab")']);
  });
});
