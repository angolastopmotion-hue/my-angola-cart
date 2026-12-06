import { describe, expect, it } from "vitest";
import { effectivePlan, productAllowance, templateAllowed, PLAN_FEATURES, HOTMART_CHECKOUTS, planCheckoutLink } from "./planRules";
const now = new Date("2026-10-09T12:00:00Z");
describe("regras dos planos", () => {
 it("grátis permite 2 produtos e dois modelos", () => expect([PLAN_FEATURES.gratis.maxProducts, PLAN_FEATURES.gratis.templates?.length]).toEqual([2, 2]));
 it("semanal permite 100 produtos", () => expect(PLAN_FEATURES.semanal.maxProducts).toBe(100));
 it("avisa antes de atingir o limite grátis", () => expect(productAllowance(1, 2)).toEqual({ remaining: 1, reached: false, warning: true }));
 it("bloqueia ao atingir os 2 produtos grátis", () => expect(productAllowance(2, 2).reached).toBe(true));
 it("assinatura expirada volta para grátis", () => expect(effectivePlan({ id: "1", plan_code: "mensal", status: "ativa", trial_ends_at: null, current_period_end: "2026-10-08T12:00:00Z" }, now)).toBe("gratis"));
 it("contas antigas em teste passam a usar o plano grátis", () => expect(effectivePlan({ id: "1", plan_code: "trial", status: "trial", trial_ends_at: "2026-10-10T12:00:00Z", current_period_end: null }, now)).toBe("gratis"));
 it("grátis não libera modelo premium", () => expect(templateAllowed(PLAN_FEATURES.gratis, "fashion")).toBe(false));
 it("vídeo e checkout são exclusivos de Mensal e Anual", () => expect([PLAN_FEATURES.semanal.video, PLAN_FEATURES.semanal.checkout, PLAN_FEATURES.mensal.video, PLAN_FEATURES.anual.checkout]).toEqual([false, false, true, true]));
 it("cada plano abre o checkout Hotmart correto", () => expect([planCheckoutLink("semanal"), planCheckoutLink("mensal"), planCheckoutLink("anual")]).toEqual([HOTMART_CHECKOUTS.semanal, HOTMART_CHECKOUTS.mensal, HOTMART_CHECKOUTS.anual]));
});
