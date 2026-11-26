import { describe, expect, it } from "vitest";
import { effectivePlan, productAllowance, templateAllowed, PLAN_FEATURES } from "./planRules";
const now = new Date("2026-10-09T12:00:00Z");
describe("regras dos planos", () => {
 it("grátis permite 10 produtos", () => expect(PLAN_FEATURES.gratis.maxProducts).toBe(10));
 it("semanal permite 100 produtos", () => expect(PLAN_FEATURES.semanal.maxProducts).toBe(100));
 it("avisa ao chegar a 80% do limite", () => expect(productAllowance(8, 10)).toEqual({ remaining: 2, reached: false, warning: true }));
 it("bloqueia no limite", () => expect(productAllowance(10, 10).reached).toBe(true));
 it("assinatura expirada volta para grátis", () => expect(effectivePlan({ id: "1", plan_code: "mensal", status: "ativa", trial_ends_at: null, current_period_end: "2026-10-08T12:00:00Z" }, now)).toBe("gratis"));
 it("teste ativo libera recursos premium", () => expect(effectivePlan({ id: "1", plan_code: "trial", status: "trial", trial_ends_at: "2026-10-10T12:00:00Z", current_period_end: null }, now)).toBe("trial"));
 it("grátis não libera modelo premium", () => expect(templateAllowed(PLAN_FEATURES.gratis, "fashion")).toBe(false));
 it("vídeo e checkout são exclusivos de Mensal e Anual", () => expect([PLAN_FEATURES.semanal.video, PLAN_FEATURES.semanal.checkout, PLAN_FEATURES.mensal.video, PLAN_FEATURES.anual.checkout]).toEqual([false, false, true, true]));
});
