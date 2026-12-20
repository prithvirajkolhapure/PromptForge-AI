import { env } from "cloudflare:workers";
import { getChatGPTUser } from "@/app/chatgpt-auth";
import { getDb } from "@/db";
import { prompts } from "@/db/schema";
import { and, desc, eq } from "drizzle-orm";
import { reply, sameSite, recordSchema } from "@/lib/validation";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getChatGPTUser();
  if (!user) return reply({ account: null, cloud: false, records: [] });
  const account = user.fullName || user.email.split("@")[0];
  const rows = await getDb()
    .select({ data: prompts.data })
    .from(prompts)
    .where(eq(prompts.owner, user.userId))
    .orderBy(desc(prompts.saved), desc(prompts.updated))
    .limit(250);
  return reply({
    account,
    cloud: Boolean(env.OPENAI_API_KEY),
    records: rows.map((row) => JSON.parse(row.data)),
  });
}

export async function POST(req: Request) {
  const user = await getChatGPTUser();
  if (!user || !sameSite(req)) return reply({ error: "Sign in required." }, 403);
  if (Number(req.headers.get("content-length")) > 120000) return reply({}, 413);
  const data = await req.json().catch(() => null);
  const parsed = recordSchema.safeParse(data);
  if (!parsed.success)
    return reply({ error: "Remove sensitive information and check the prompt length." }, 400);
  const item = { ...parsed.data, updated: Date.now() };
  const fields = { data: JSON.stringify(item), updated: item.updated, saved: item.saved };
  await getDb()
    .insert(prompts)
    .values({ owner: user.userId, id: item.id, ...fields })
    .onConflictDoUpdate({ target: [prompts.owner, prompts.id], set: fields });
  return reply({ updated: item.updated });
}
export async function DELETE(req: Request) {
  const user = await getChatGPTUser();
  if (!user || !sameSite(req)) return reply({}, 403);
  const body = (await req.json().catch(() => null)) as { id?: string } | null;
  if (typeof body?.id !== "string") return reply({}, 400);
  await getDb()
    .delete(prompts)
    .where(and(eq(prompts.id, body.id), eq(prompts.owner, user.userId)));
  return reply({ ok: true });
}
