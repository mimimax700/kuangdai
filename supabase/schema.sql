-- 梁山水泊胶带官网：Supabase schema（kuangdai_ 前缀，与字间表隔离）
-- 在 Supabase SQL Editor 或 Management API 执行。管理员初始密码不在此文件内，
-- 见 README 的初始化说明（单独执行一条 insert，密码用 crypt 哈希存储）。
create extension if not exists pgcrypto with schema extensions;

create table if not exists public.kuangdai_site_content (
  id text primary key check (id in ('main', 'en')), -- main=中文内容，en=英文内容
  content jsonb not null check (jsonb_typeof(content) = 'object'),
  updated_at timestamptz not null default now()
);

create table if not exists public.kuangdai_inquiries (
  id bigint generated always as identity primary key,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  company_name text not null default '' check (char_length(company_name) <= 180),
  email text not null check (char_length(email) between 3 and 254 and email like '%@%.%'),
  phone text not null default '' check (char_length(phone) <= 40),
  message text not null check (char_length(btrim(message)) between 1 and 3000),
  created_at timestamptz not null default now()
);

create table if not exists public.kuangdai_admins (
  id int primary key check (id = 1),
  username text not null unique check (char_length(username) between 1 and 64),
  password_hash text not null,
  failed_attempts int not null default 0,
  locked_until timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists public.kuangdai_admin_sessions (
  token_hash text primary key,
  admin_id int not null references public.kuangdai_admins(id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists kuangdai_admin_sessions_expires_idx
  on public.kuangdai_admin_sessions (expires_at);

alter table public.kuangdai_site_content enable row level security;
alter table public.kuangdai_inquiries enable row level security;
alter table public.kuangdai_admins enable row level security;
alter table public.kuangdai_admin_sessions enable row level security;

revoke all on public.kuangdai_site_content from anon, authenticated;
revoke all on public.kuangdai_inquiries from anon, authenticated;
revoke all on public.kuangdai_admins from anon, authenticated;
revoke all on public.kuangdai_admin_sessions from anon, authenticated;
grant select on public.kuangdai_site_content to anon, authenticated;
grant insert on public.kuangdai_inquiries to anon, authenticated;
grant usage, select on sequence public.kuangdai_inquiries_id_seq to anon, authenticated;

drop policy if exists kuangdai_content_public_read on public.kuangdai_site_content;
create policy kuangdai_content_public_read on public.kuangdai_site_content
  for select to anon, authenticated using (true);

drop policy if exists kuangdai_inquiry_public_insert on public.kuangdai_inquiries;
create policy kuangdai_inquiry_public_insert on public.kuangdai_inquiries
  for insert to anon, authenticated with check (true);
-- 管理员表/会话表无任何 policy：公众直连一律拒绝，只能经下方 security definer RPC。

create or replace function public.kuangdai_admin_id_for_token(p_token text)
returns int language sql stable security definer set search_path = public, extensions as $$
  select admin_id from public.kuangdai_admin_sessions
  where token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex')
    and expires_at > now()
$$;
revoke all on function public.kuangdai_admin_id_for_token(text) from public;
-- Storage RLS 策略以请求角色求值，需要 execute；该函数只回答令牌是否有效，
-- 令牌为 256 位随机值，不构成可利用的预言机。
grant execute on function public.kuangdai_admin_id_for_token(text) to anon, authenticated;

create or replace function public.kuangdai_admin_login(p_username text, p_password text)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare
  v_admin public.kuangdai_admins%rowtype;
  v_token text;
  v_expires timestamptz := now() + interval '12 hours';
begin
  select * into v_admin from public.kuangdai_admins where username = p_username;
  if not found then
    raise exception '用户名或密码不正确' using errcode = '28000';
  end if;
  if v_admin.locked_until is not null and v_admin.locked_until > now() then
    raise exception '登录失败次数过多，请 15 分钟后再试' using errcode = '28000';
  end if;
  if v_admin.password_hash <> crypt(coalesce(p_password, ''), v_admin.password_hash) then
    update public.kuangdai_admins set
      failed_attempts = failed_attempts + 1,
      locked_until = case when failed_attempts + 1 >= 5 then now() + interval '15 minutes' else locked_until end,
      updated_at = now()
    where id = v_admin.id;
    raise exception '用户名或密码不正确' using errcode = '28000';
  end if;
  update public.kuangdai_admins set failed_attempts = 0, locked_until = null, updated_at = now()
    where id = v_admin.id;
  delete from public.kuangdai_admin_sessions where expires_at <= now();
  v_token := encode(gen_random_bytes(32), 'hex');
  insert into public.kuangdai_admin_sessions (token_hash, admin_id, expires_at)
  values (encode(digest(v_token, 'sha256'), 'hex'), v_admin.id, v_expires);
  return jsonb_build_object('token', v_token, 'username', v_admin.username, 'expires_at', v_expires);
end $$;

create or replace function public.kuangdai_admin_me(p_token text)
returns jsonb language sql stable security definer set search_path = public, extensions as $$
  select case when a.id is null then null else
    jsonb_build_object('username', a.username, 'expires_at', s.expires_at) end
  from (select public.kuangdai_admin_id_for_token(p_token) as admin_id) t
  left join public.kuangdai_admins a on a.id = t.admin_id
  left join public.kuangdai_admin_sessions s
    on s.admin_id = a.id
   and s.token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex')
$$;

create or replace function public.kuangdai_admin_logout(p_token text)
returns boolean language sql security definer set search_path = public, extensions as $$
  delete from public.kuangdai_admin_sessions
  where token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex')
  returning true
$$;

create or replace function public.kuangdai_admin_save_content(p_token text, p_content jsonb)
returns boolean language plpgsql security definer set search_path = public, extensions as $$
begin
  if public.kuangdai_admin_id_for_token(p_token) is null then
    raise exception '管理员登录已过期，请重新登录' using errcode = '28000';
  end if;
  if p_content is null or jsonb_typeof(p_content) <> 'object' then
    raise exception '网站内容格式不正确';
  end if;
  if octet_length(p_content::text) > 2000000 then
    raise exception '网站内容过大';
  end if;
  insert into public.kuangdai_site_content (id, content, updated_at)
  values ('main', p_content, now())
  on conflict (id) do update set content = excluded.content, updated_at = now();
  return true;
end $$;

-- 按语言保存：p_lang='zh' 写 main 行，'en' 写 en 行，互不覆盖（后台中英切换编辑用）
create or replace function public.kuangdai_admin_save_content_lang(p_token text, p_lang text, p_content jsonb)
returns boolean language plpgsql security definer set search_path = public, extensions as $$
declare v_id text;
begin
  if public.kuangdai_admin_id_for_token(p_token) is null then
    raise exception '管理员登录已过期，请重新登录' using errcode = '28000';
  end if;
  v_id := case p_lang when 'zh' then 'main' when 'en' then 'en' else null end;
  if v_id is null then
    raise exception '语言参数不正确';
  end if;
  if p_content is null or jsonb_typeof(p_content) <> 'object' then
    raise exception '网站内容格式不正确';
  end if;
  if octet_length(p_content::text) > 2000000 then
    raise exception '网站内容过大';
  end if;
  insert into public.kuangdai_site_content (id, content, updated_at)
  values (v_id, p_content, now())
  on conflict (id) do update set content = excluded.content, updated_at = now();
  return true;
end $$;

create or replace function public.kuangdai_admin_list_inquiries(p_token text)
returns jsonb language plpgsql stable security definer set search_path = public, extensions as $$
declare v_result jsonb;
begin
  if public.kuangdai_admin_id_for_token(p_token) is null then
    raise exception '管理员登录已过期，请重新登录' using errcode = '28000';
  end if;
  select coalesce(jsonb_agg(row_to_json(i)::jsonb order by i."createdAt" desc), '[]'::jsonb)
    into v_result
  from (select id, name, company_name as "companyName", email, phone, message,
               created_at as "createdAt"
        from public.kuangdai_inquiries order by created_at desc limit 200) i;
  return v_result;
end $$;

create or replace function public.kuangdai_admin_change_password(p_token text, p_old_password text, p_new_password text)
returns boolean language plpgsql security definer set search_path = public, extensions as $$
declare v_id int := public.kuangdai_admin_id_for_token(p_token);
begin
  if v_id is null then
    raise exception '管理员登录已过期，请重新登录' using errcode = '28000';
  end if;
  if char_length(coalesce(p_new_password, '')) < 10 then
    raise exception '新密码至少 10 位';
  end if;
  update public.kuangdai_admins
  set password_hash = crypt(p_new_password, gen_salt('bf', 12)), updated_at = now()
  where id = v_id and password_hash = crypt(coalesce(p_old_password, ''), password_hash);
  if not found then
    raise exception '当前密码不正确' using errcode = '28000';
  end if;
  -- 改密后注销其他会话，只保留当前会话
  delete from public.kuangdai_admin_sessions
  where admin_id = v_id
    and token_hash <> encode(digest(p_token, 'sha256'), 'hex');
  return true;
end $$;

revoke all on function public.kuangdai_admin_login(text, text) from public;
revoke all on function public.kuangdai_admin_me(text) from public;
revoke all on function public.kuangdai_admin_logout(text) from public;
revoke all on function public.kuangdai_admin_save_content(text, jsonb) from public;
revoke all on function public.kuangdai_admin_save_content_lang(text, text, jsonb) from public;
revoke all on function public.kuangdai_admin_list_inquiries(text) from public;
revoke all on function public.kuangdai_admin_change_password(text, text, text) from public;
grant execute on function public.kuangdai_admin_login(text, text) to anon, authenticated;
grant execute on function public.kuangdai_admin_me(text) to anon, authenticated;
grant execute on function public.kuangdai_admin_logout(text) to anon, authenticated;
grant execute on function public.kuangdai_admin_save_content(text, jsonb) to anon, authenticated;
grant execute on function public.kuangdai_admin_save_content_lang(text, text, jsonb) to anon, authenticated;
grant execute on function public.kuangdai_admin_list_inquiries(text) to anon, authenticated;
grant execute on function public.kuangdai_admin_change_password(text, text, text) to anon, authenticated;

-- 媒体桶：公开读；写入必须携带有效管理员会话令牌请求头 x-kuangdai-admin-token
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('kuangdai-media', 'kuangdai-media', true, 33554432,
        array['image/jpeg','image/png','image/webp','video/mp4','video/quicktime','video/webm'])
on conflict (id) do update set public = true,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists kuangdai_media_public_read on storage.objects;
create policy kuangdai_media_public_read on storage.objects
  for select to anon, authenticated using (bucket_id = 'kuangdai-media');

drop policy if exists kuangdai_media_admin_insert on storage.objects;
create policy kuangdai_media_admin_insert on storage.objects
  for insert to anon, authenticated with check (
    bucket_id = 'kuangdai-media'
    and public.kuangdai_admin_id_for_token(
      coalesce((current_setting('request.headers', true)::json ->> 'x-kuangdai-admin-token'), '')
    ) is not null
  );

drop policy if exists kuangdai_media_admin_update on storage.objects;
create policy kuangdai_media_admin_update on storage.objects
  for update to anon, authenticated using (
    bucket_id = 'kuangdai-media'
    and public.kuangdai_admin_id_for_token(
      coalesce((current_setting('request.headers', true)::json ->> 'x-kuangdai-admin-token'), '')
    ) is not null
  ) with check (bucket_id = 'kuangdai-media');

drop policy if exists kuangdai_media_admin_delete on storage.objects;
create policy kuangdai_media_admin_delete on storage.objects
  for delete to anon, authenticated using (
    bucket_id = 'kuangdai-media'
    and public.kuangdai_admin_id_for_token(
      coalesce((current_setting('request.headers', true)::json ->> 'x-kuangdai-admin-token'), '')
    ) is not null
  );
