// Unit tests for the Iesniegts provisional check, especially the submission deadline rule.
import { assert, assertEquals } from "jsr:@std/assert@1.0.13";
import { evaluate, workingDaysUntil, type Rules } from "../supabase/functions/_shared/eligibility.ts";
import rulesJson from "../supabase/functions/_shared/rules/iesniegts.json" with { type: "json" };

const rules = rulesJson as unknown as Rules;
const now = new Date("2026-12-16T10:00:00Z"); // Wednesday
const good = { participation: "vienpersoniski", eis_account: "jā, ir abi", tax_debt: "nē" };
const withMin = (min: number | null): Rules => ({ ...rules, deadline_check: { ...rules.deadline_check!, min_working_days_before_deadline: min } });

Deno.test("working days skip weekends", () => {
  assertEquals(workingDaysUntil("2026-12-16", "2026-12-18"), 2); // Thu, Fri
  assertEquals(workingDaysUntil("2026-12-18", "2026-12-21"), 1); // Mon
  assertEquals(workingDaysUntil("2026-12-16", "2026-12-16"), 0);
});

Deno.test("the configured minimum is 5 working days (Žanis, 16.12.2026)", () => {
  assertEquals(rules.deadline_check!.min_working_days_before_deadline, 5);
});

Deno.test("future deadline, minimum not set: jāprecizē", () => {
  const r = evaluate(withMin(null), "Pilns piedāvājums", good, now, { deadline: "2027-03-15" });
  assertEquals(r.programmes[0].verdict, "unclear");
  assert(r.programmes[0].reasons_lv.some((t) => t.includes("vēl nav pienācis")));
});

Deno.test("with a minimum: enough working days and good answers: visticamāk atbilst", () => {
  const r = evaluate(withMin(5), "EVIPD + kvalifikācijas dokumenti", good, now, { deadline: "2027-01-15" });
  assertEquals(r.programmes[0].verdict, "pass", JSON.stringify(r));
});

Deno.test("with a minimum: too close: jāprecizē", () => {
  const r = evaluate(withMin(5), "Pilns piedāvājums", good, now, { deadline: "2026-12-18" });
  assertEquals(r.programmes[0].verdict, "unclear");
  assert(r.programmes[0].reasons_lv.some((t) => t.includes("mazāk darba dienu")));
});

Deno.test("deadline passed: visticamāk neatbilst; today or missing: jāprecizē", () => {
  assertEquals(evaluate(rules, "Pilns piedāvājums", good, now, { deadline: "2026-12-15" }).programmes[0].verdict, "fail");
  assertEquals(evaluate(rules, "Pilns piedāvājums", good, now, { deadline: "2026-12-16" }).programmes[0].verdict, "unclear");
  assertEquals(evaluate(rules, "Pilns piedāvājums", good, now, {}).programmes[0].verdict, "unclear");
});

Deno.test("monitoring has no deadline check; consultation shows both", () => {
  const m = evaluate(rules, "Abonements - Pamata (17 €/mēn.)", {}, now, { deadline: "2026-01-01" });
  assertEquals(m.programmes.map((p) => p.code), ["monitoring"]);
  assert(!m.programmes[0].reasons_lv.some((t) => t.includes("pagājis")));
  const c = evaluate(rules, "Vēl nezinu, gribu konsultāciju", {}, now, {});
  assertEquals(c.programmes.map((p) => p.code), ["tender_full", "monitoring"]);
});

Deno.test("every landing page service is mapped", () => {
  for (const s of ["Atrast man piemērotus iepirkumus", "EVIPD + kvalifikācijas dokumenti", "Pilns piedāvājums", "Abonements - Pamata (17 €/mēn.)", "Abonements - Standarta (44 €/mēn.)", "Vēl nezinu, gribu konsultāciju"]) {
    assert(s in rules.service_map, s);
  }
});
