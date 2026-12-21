import type { SiteContent } from "@/data/siteContent";
import { classifyImage, compressImageFile } from "@/lib/imageCompress";

// 公开配置：publishable key 本就是给浏览器用的，权限由 RLS / RPC 控制。
export const SUPABASE_URL = "https://qajucspmxnbitsfvnpzy.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_94eigiWWnZ0ss6lYA5vuPQ_o2Dmgsrf";
const SESSION_KEY = "kuangdai-admin-session";

export type InquiryInput = {
  name: string;
  companyName: string;
  email: string;
  phone: string;
  message: string;
};
export type Inquiry = InquiryInput & { id: number; createdAt: string };
export type AdminSession = { token: string; username: string; expiresAt: string };

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${SUPABASE_URL}${path}`, {
    ...init,
    headers: {
      apikey: SUPABASE_PUBLISHABLE_KEY,
      Authorization: `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
  });
  const text = await response.text();
  let data: unknown = null;
  if (text) {
    try { data = JSON.parse(text); } catch { data = text; }
  }
  if (!response.ok) {
    const message =
      (data as { message?: string } | null)?.message ||
      (typeof data === "string" ? data : "") ||
      `请求失败（${response.status}）`;
    throw new Error(message);
  }
  return data as T;
}

const rpc = <T>(name: string, body: Record<string, unknown>) =>
  request<T>(`/rest/v1/rpc/${name}`, { method: "POST", body: JSON.stringify(body) });

export async function fetchSiteContent(language: "zh" | "en" = "zh"): Promise<SiteContent | null> {
  const id = language === "en" ? "en" : "main";
  const rows = await request<{ content: SiteContent }[]>(
    `/rest/v1/kuangdai_site_content?id=eq.${id}&select=content`,
  );
  return rows[0]?.content ?? null;
}

export async function submitInquiry(input: InquiryInput): Promise<void> {
  await request("/rest/v1/kuangdai_inquiries", {
    method: "POST",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify({
      name: input.name.trim(),
      company_name: input.companyName.trim(),
      email: input.email.trim(),
      phone: input.phone.trim(),
      message: input.message.trim(),
    }),
  });
}

// 一次性登录链接：#session=<令牌>&expires=<ISO时间>，页面写入会话后立即抹掉地址栏片段。
function consumeSessionLink(): AdminSession | null {
  try {
    const hash = window.location.hash.replace(/^#/, "");
    if (!hash.includes("session=")) return null;
    const params = new URLSearchParams(hash);
    const token = params.get("session") ?? "";
    const expiresAt = params.get("expires") ?? "";
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
    if (!/^[a-f0-9]{64}$/.test(token) || new Date(expiresAt).getTime() <= Date.now()) return null;
    const session = { token, username: "admin", expiresAt };
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    return session;
  } catch {
    return null;
  }
}

export function loadAdminSession(): AdminSession | null {
  const linked = consumeSessionLink();
  if (linked) return linked;
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const session = JSON.parse(raw) as AdminSession;
    if (!session.token || new Date(session.expiresAt).getTime() <= Date.now()) {
      localStorage.removeItem(SESSION_KEY);
      return null;
    }
    return session;
  } catch {
    return null;
  }
}

function storeAdminSession(session: AdminSession | null) {
  if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  else localStorage.removeItem(SESSION_KEY);
}

export async function adminLogin(username: string, password: string): Promise<AdminSession> {
  const result = await rpc<{ token: string; username: string; expires_at: string }>(
    "kuangdai_admin_login",
    { p_username: username.trim(), p_password: password },
  );
  const session = { token: result.token, username: result.username, expiresAt: result.expires_at };
  storeAdminSession(session);
  return session;
}

export async function adminMe(token: string): Promise<{ username: string } | null> {
  return rpc<{ username: string } | null>("kuangdai_admin_me", { p_token: token });
}

export async function adminLogout(token: string): Promise<void> {
  try {
    await rpc<boolean>("kuangdai_admin_logout", { p_token: token });
  } finally {
    storeAdminSession(null);
  }
}

export async function adminSaveContent(token: string, content: SiteContent, language: "zh" | "en" = "zh"): Promise<void> {
  await rpc<boolean>("kuangdai_admin_save_content_lang", { p_token: token, p_lang: language, p_content: content });
}

export async function adminListInquiries(token: string): Promise<Inquiry[]> {
  return rpc<Inquiry[]>("kuangdai_admin_list_inquiries", { p_token: token });
}

export async function adminChangePassword(
  token: string,
  oldPassword: string,
  newPassword: string,
): Promise<void> {
  await rpc<boolean>("kuangdai_admin_change_password", {
    p_token: token,
    p_old_password: oldPassword,
    p_new_password: newPassword,
  });
}

const VIDEO_EXTENSIONS: Record<string, string> = {
  "video/mp4": "mp4",
  "video/quicktime": "mov",
  "video/webm": "webm",
};
const VIDEO_MAX_BYTES = 32 * 1024 * 1024;

export type UploadStatus = "compressing" | "uploading";
export type UploadResult = {
  url: string;
  originalSize: number;
  finalSize: number;
  compressed: boolean;
};

/**
 * 上传媒体：图片先在本地自动压缩（缩放 + WebP，目标 ≤600 KB）再上传，
 * 所有后台入口（封面、图库、Logo、正文插图、粘贴）统一受益；视频原样上传。
 */
export async function adminUploadMediaWithInfo(
  file: File,
  onStatus?: (status: UploadStatus) => void,
): Promise<UploadResult> {
  const session = loadAdminSession();
  if (!session) throw new Error("管理员登录已过期，请重新登录");

  let body: Blob = file;
  let extension: string;
  let contentType: string;
  let originalSize = file.size;
  let finalSize = file.size;
  let compressed = false;

  if (file.type.startsWith("video/") || VIDEO_EXTENSIONS[file.type]) {
    extension = VIDEO_EXTENSIONS[file.type];
    if (!extension) throw new Error("请上传 MP4、MOV 或 WebM 视频");
    if (file.size > VIDEO_MAX_BYTES) throw new Error("单个视频不能超过 32 MiB");
    contentType = file.type;
  } else if (classifyImage(file) !== "unsupported" || file.type.startsWith("image/")) {
    onStatus?.("compressing");
    const result = await compressImageFile(file);
    body = result.blob;
    extension = result.extension;
    contentType = result.contentType;
    originalSize = result.originalSize;
    finalSize = result.finalSize;
    compressed = result.compressed;
  } else {
    throw new Error("不支持的文件类型，请上传图片或视频");
  }

  onStatus?.("uploading");
  const path = `cms/${crypto.randomUUID()}.${extension}`;
  const response = await fetch(`${SUPABASE_URL}/storage/v1/object/kuangdai-media/${path}`, {
    method: "POST",
    headers: {
      apikey: SUPABASE_PUBLISHABLE_KEY,
      Authorization: `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
      "Content-Type": contentType,
      "x-kuangdai-admin-token": session.token,
      "x-upsert": "false",
    },
    body,
  });
  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as { message?: string } | null;
    throw new Error(data?.message || `上传失败（${response.status}）`);
  }
  return {
    url: `${SUPABASE_URL}/storage/v1/object/public/kuangdai-media/${path}`,
    originalSize,
    finalSize,
    compressed,
  };
}

export async function adminUploadMedia(
  file: File,
  onStatus?: (status: UploadStatus) => void,
): Promise<string> {
  return (await adminUploadMediaWithInfo(file, onStatus)).url;
}
