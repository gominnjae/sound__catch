// Sound Catch 저장 API — 브라우저에서 암호화된 기록(iv, ct)만 받아서 보관해요.
// 서버는 휴대폰 번호도, 기록 내용도 알 수 없어요.
import { getStore } from "@netlify/blobs";

const ID = /^sc[0-9a-z]{1,40}_[0-9a-f]{24}$/;
const PREFIX = /^sc[0-9a-z]{1,40}_$/;
const json = (o, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json" } });

export default async (req) => {
  const store = getStore("soundcatch");
  const url = new URL(req.url);

  if (req.method === "GET") {
    const prefix = url.searchParams.get("prefix") || "";
    if (!PREFIX.test(prefix)) return json({ error: "bad prefix" }, 400);
    const { blobs } = await store.list({ prefix });
    const docs = [];
    for (const b of blobs) {
      const v = await store.get(b.key, { type: "json" });
      if (v) docs.push({ id: b.key, v });
    }
    return json({ docs });
  }

  const id = url.searchParams.get("id") || "";
  if (!ID.test(id)) return json({ error: "bad id" }, 400);

  if (req.method === "PUT") {
    let body;
    try { body = await req.json(); } catch { return json({ error: "bad body" }, 400); }
    if (!body || typeof body.iv !== "string" || typeof body.ct !== "string" || body.ct.length > 1000000)
      return json({ error: "bad body" }, 400);
    await store.setJSON(id, { v: 1, iv: body.iv, ct: body.ct });
    return json({ ok: true });
  }

  if (req.method === "DELETE") {
    await store.delete(id);
    return json({ ok: true });
  }

  return json({ error: "method not allowed" }, 405);
};

export const config = { path: "/api/store" };
