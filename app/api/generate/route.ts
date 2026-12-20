import { env } from "cloudflare:workers";
import { getChatGPTUser } from "@/app/chatgpt-auth";
import { reply, sameSite, generationSchema } from "@/lib/validation";
import { editorData, editorInstruction } from "@/lib/forge";

export async function POST(req: Request) {
  if (!sameSite(req) || !(await getChatGPTUser())) return reply({ error: "Sign in required." }, 403);
  if (!env.OPENAI_API_KEY) return reply({ error: "Cloud AI is not connected." }, 503);
  if (Number(req.headers.get("content-length")) > 100000) return reply({}, 413);
  const parsed = generationSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return reply({ error: "Check the input length and mask sensitive details." }, 400);
  const p = parsed.data,
    isEdit = p.task === "optimize";
  try {
    const upstream = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + env.OPENAI_API_KEY },
      signal: AbortSignal.timeout(55000),
      body: JSON.stringify({
        model: env.OPENAI_MODEL || "gpt-4.1-mini",
        store: false,
        max_output_tokens: isEdit ? 2800 : 1800,
        instructions: isEdit
          ? editorInstruction
          : "Fulfill the user's request concisely. Do not claim to have run code or used any external tools.",
        input: isEdit ? editorData(p.input, p.options, p.answers) : p.input,
      }),
    });
    if (!upstream.ok)
      return reply(
        {
          error:
            upstream.status === 429
              ? "AI usage limit reached. Try again later."
              : "The AI service did not complete the request.",
        },
        502,
      );
    const data = (await upstream.json()) as {
      status: string;
      output?: { type: string; content?: { type: string; text?: string }[] }[];
      usage?: { total_tokens: number };
    };
    const output = data.output
      ?.filter((i) => i.type === "message")
      .flatMap((i) => i.content || [])
      .filter((v) => v.type === "output_text")
      .map((c) => c.text)
      .join("\n")
      .trim();
    if (!output || output.length > 16000 || data.status !== "completed")
      return reply({ error: "No complete response. Try a shorter prompt." }, 422);
    return reply({ output, tokens: data.usage?.total_tokens });
  } catch {
    return reply({ error: "AI service unavailable. Try again later." }, 502);
  }
}
