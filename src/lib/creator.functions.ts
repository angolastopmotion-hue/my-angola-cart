import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

// This is only an entry screen check. Actual administration always requires
// the authenticated creator's role, enforced independently by database RLS.
export const verifyCreatorCode = createServerFn({ method: "POST" })
  .inputValidator(z.object({ code: z.string().max(32) }))
  .handler(async ({ data }) => {
    const { createHash, timingSafeEqual } = await import("node:crypto");
    const expected = process.env["CREATOR_ACCESS_CODE"];
    if (!expected) throw new Error("Entrada do criador indisponível.");
    const hash = (value: string) => createHash("sha256").update(value).digest();
    return { ok: timingSafeEqual(hash(data.code), hash(expected)) };
  });