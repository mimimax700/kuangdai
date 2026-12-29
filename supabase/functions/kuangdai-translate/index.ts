// kuangdai-translate: 中文资讯 → 英文翻译（仅管理员可调用）
// 密钥：Supabase Edge Function Secret `GEMINI_API_KEY`（可选 `GEMINI_MODEL`）。
// 未配置密钥时返回 503 not_configured，前端优雅降级，中文保存不受影响。
// 部署：Management API /functions/deploy?slug=kuangdai-translate，verify_jwt=false
// （管理员身份由本函数校验 kuangdai_admin_me RPC，不依赖 Supabase Auth JWT）。

const ALLOWED_ORIGINS = new Set([
  "https://shuipobelt.com",
  "https://www.shuipobelt.com",
  "https://kuangdai.duckdns.org",
  "http://localhost:3000",
  "http://localhost:4173",
]);

const FIELDS = ["title", "category", "excerpt", "body", "seoTitle", "seoDescription", "seoKeywords"] as const;
type ArticleFields = Record<(typeof FIELDS)[number], string>;

const MAX_TOTAL_CHARS = 60_000;
const RATE_LIMIT = 30; // 每管理员每小时
const rateBuckets = new Map<string, number[]>();

function corsHeaders(origin: string | null): Record<string, string> {
  const allowed = origin && ALLOWED_ORIGINS.has(origin) ? origin : "https://kuangdai.duckdns.org";
  return {
    "Access-Control-Allow-Origin": allowed,
    "Access-Control-Allow-Headers": "authorization, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    Vary: "Origin",
  };
}

function json(origin: string | null, status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(origin), "Content-Type": "application/json" },
  });
}

async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function verifyAdmin(token: string): Promise<boolean> {
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  if (!supabaseUrl || !anonKey) return false;
  try {
    const res = await fetch(`${supabaseUrl}/rest/v1/rpc/kuangdai_admin_me`, {
      method: "POST",
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${anonKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ p_token: token }),
    });
    if (!res.ok) return false;
    const data = await res.json().catch(() => null);
    return Boolean(data && typeof data === "object" && (data as { username?: string }).username);
  } catch {
    return false;
  }
}

const GLOSSARY = [
  "输送带 = conveyor belt",
  "阻燃 = flame-retardant",
  "钢丝绳芯输送带 = steel cord conveyor belt",
  "整芯输送带 = solid woven conveyor belt",
  "织物芯 = fabric carcass / ply fabric core",
  "覆盖胶 = cover rubber / cover layer",
  "骨架层 = carcass",
  "层间粘合层 = bonding layer",
  "抗静电 = antistatic",
  "耐磨 = wear-resistant",
  "耐热耐候 = heat- and weather-resistant",
  "煤矿井下 = underground coal mine",
  "矿山 = mining / mine",
  "托辊 = idler",
  "滚筒 = pulley",
  "跑偏 = mistracking",
  "接头 = splice",
  "选型 = selection",
  "梁山水泊胶带股份有限公司 = LIANGSHAN SHUIPO CONVEYOR BELT CO., LTD.",
  "水泊胶带 = Shuipo Conveyor Belt",
].join("\n");

function buildPrompt(article: ArticleFields): string {
  return [
    "You are a professional Chinese-to-English translator for a mining conveyor belt manufacturer.",
    "Translate every field of the JSON object below from Simplified Chinese to natural, professional English.",
    "Rules:",
    "- Output ONLY a JSON object with exactly the same keys.",
    "- The `body` field is rich-text HTML: translate only the visible text. Preserve every HTML tag, attribute, inline style, link URL and image URL exactly as-is. Do not add or remove tags.",
    "- Empty strings stay empty. Numbers, dates, units and model names stay unchanged.",
    "- The result must contain NO Chinese characters; transliterate proper names into English/pinyin.",
    "- seoKeywords: translate each keyword, keep comma separation.",
    "Terminology glossary (use consistently):",
    GLOSSARY,
    "",
    "Input JSON:",
    JSON.stringify(article),
  ].join("\n");
}

async function translateWithGemini(apiKey: string, article: ArticleFields): Promise<ArticleFields> {
  const model = Deno.env.get("GEMINI_MODEL") || "gemini-3.5-flash-lite";
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: buildPrompt(article) }] }],
        generationConfig: { responseMimeType: "application/json", temperature: 0.2 },
      }),
    },
  );
  if (!res.ok) {
    const detail = (await res.text().catch(() => "")).slice(0, 300);
    throw new Error(`翻译服务暂时不可用（${res.status}）${detail ? "：" + detail : ""}`);
  }
  const data = await res.json().catch(() => null);
  const text = data?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? "").join("") ?? "";
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error("翻译结果格式异常，请重试");
  }
  const out = {} as ArticleFields;
  for (const field of FIELDS) {
    const value = (parsed as Record<string, unknown>)?.[field];
    if (typeof value !== "string") throw new Error("翻译结果不完整，请重试");
    out[field] = value;
  }
  if (FIELDS.some((f) => /[\u4e00-\u9fff]/.test(out[f]))) {
    throw new Error("翻译结果仍含中文，请重试");
  }
  return out;
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders(origin) });
  if (req.method !== "POST") return json(origin, 405, { code: "method_not_allowed", message: "只支持 POST" });
  if (origin && !ALLOWED_ORIGINS.has(origin)) {
    return json(origin, 403, { code: "forbidden_origin", message: "来源不允许" });
  }

  let payload: { token?: unknown; article?: Record<string, unknown> };
  try {
    payload = await req.json();
  } catch {
    return json(origin, 400, { code: "bad_request", message: "请求格式不对" });
  }
  const token = typeof payload.token === "string" ? payload.token : "";
  if (!/^[a-f0-9]{64}$/.test(token) || !(await verifyAdmin(token))) {
    return json(origin, 401, { code: "unauthorized", message: "管理员登录已过期，请重新登录" });
  }

  const bucketKey = await sha256Hex(token);
  const now = Date.now();
  const recent = (rateBuckets.get(bucketKey) ?? []).filter((t) => now - t < 3_600_000);
  if (recent.length >= RATE_LIMIT) {
    return json(origin, 429, { code: "rate_limited", message: "翻译太频繁了，请稍后再试" });
  }
  recent.push(now);
  rateBuckets.set(bucketKey, recent);

  const article = {} as ArticleFields;
  let total = 0;
  for (const field of FIELDS) {
    const value = payload.article?.[field];
    article[field] = typeof value === "string" ? value : "";
    total += article[field].length;
  }
  if (!article.title.trim()) return json(origin, 400, { code: "bad_request", message: "文章标题为空" });
  if (total > MAX_TOTAL_CHARS) return json(origin, 413, { code: "too_large", message: "文章太长，无法自动翻译" });

  const apiKey = Deno.env.get("GEMINI_API_KEY");
  if (!apiKey) {
    return json(origin, 503, {
      code: "not_configured",
      message: "自动翻译还没配置密钥：请到 Supabase 后台 Edge Functions → Secrets 添加 GEMINI_API_KEY 后再试。中文文章已正常保存，英文版暂未同步。",
    });
  }

  try {
    const translated = await translateWithGemini(apiKey, article);
    return json(origin, 200, { ok: true, article: translated });
  } catch (error) {
    return json(origin, 502, {
      code: "translate_failed",
      message: error instanceof Error ? error.message : "翻译失败，请稍后重试",
    });
  }
});
