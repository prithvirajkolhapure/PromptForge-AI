import { z } from "zod";
import { targets, styles, languages, tones, redact } from "./forge";

const safeString = (max: number) =>
  z
    .string()
    .max(max)
    .refine((s) => !redact(s).flags.length);
const options = z.object({
  target: z.enum(targets),
  style: z.enum(styles),
  language: z.enum(languages),
  tone: z.enum(tones),
  context: safeString(800),
});
const answers = z.record(safeString(60), safeString(240)).refine((a) => Object.keys(a).length <= 5);
const input = safeString(5000).refine((s) => s.trim().length > 0);
export const recordSchema = options.extend({
  id: z.string().uuid(),
  saved: z.boolean(),
  answers,
  input,
  output: safeString(16000).refine((s) => !!s.trim()),
  engine: z.enum(["Local", "Browser AI", "OpenAI"]),
  updated: z.number(),
});
export const generationSchema = z.discriminatedUnion("task", [
  z.object({ task: z.literal("optimize"), input, options, answers }),
  z.object({ task: z.literal("run"), input: safeString(16000).refine((s) => !!s.trim()) }),
]);
export function reply(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
}
export function sameSite(req: Request) {
  const origin = req.headers.get("origin");
  if (req.headers.get("sec-fetch-site") === "cross-site") return false;
  if (origin && origin !== new URL(req.url).origin && req.headers.get("sec-fetch-site") !== "same-origin")
    return false;
  return req.headers.get("content-type")?.split(";")[0] === "application/json";
}
