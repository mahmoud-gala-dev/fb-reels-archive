-- أرشيف ريلز — مخطط Supabase (0001)
-- كل جدول مربوط بـuser_id، وRLS مقفول على صاحب الصف (شوف 0002_rls.sql).
-- الشكل ماشي على state الحالي في app.js: entries / articles / tagMeta / folders / sections / prefs / meta / tombstones.

create extension if not exists pgcrypto;

-- دالة مشتركة: تحديث updated_at وزيادة rev عند أي تعديل
create or replace function public.fra_touch() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  new.rev = coalesce(old.rev, 0) + 1;
  return new;
end $$;

-- ===== reels =====
create table if not exists public.reels (
  id            text primary key,
  user_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  url           text not null,
  title         text default '',
  description   text default '',
  kind          text default '',
  tags          text[] not null default '{}',
  fav           boolean not null default false,
  watched       boolean not null default false,
  applied       boolean not null default false,
  watched_at    text default '',
  applied_at    text default '',
  keep_active   boolean not null default false,
  folder_id     text default '',
  section_id    text default '',
  comments      jsonb not null default '[]'::jsonb,
  resources     jsonb not null default '[]'::jsonb,
  highlights    jsonb not null default '[]'::jsonb,
  history       jsonb not null default '[]'::jsonb,
  transcript    jsonb,
  article_meta  jsonb,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  rev           integer not null default 1
);

create index if not exists reels_user_created_idx on public.reels (user_id, created_at desc);
create index if not exists reels_user_tags_idx on public.reels using gin (tags);
create unique index if not exists reels_user_url_idx on public.reels (user_id, url);

drop trigger if exists reels_touch on public.reels;
create trigger reels_touch before update on public.reels
for each row execute function public.fra_touch();

-- ===== articles (نص المقالة منفصل زي IndexedDB عندنا) =====
create table if not exists public.articles (
  reel_id     text not null,
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  markdown    text default '',
  html        text default '',
  title       text default '',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  rev         integer not null default 1,
  primary key (user_id, reel_id)
);

drop trigger if exists articles_touch on public.articles;
create trigger articles_touch before update on public.articles
for each row execute function public.fra_touch();

-- ===== tags (tagMeta الحالي: لون/أب/مخفي/مثبت) =====
create table if not exists public.tags (
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  key         text not null,
  name        text not null,
  color       text default '',
  parent      text default '',
  hidden      boolean not null default false,
  pinned      boolean not null default false,
  updated_at  timestamptz not null default now(),
  rev         integer not null default 1,
  primary key (user_id, key)
);

drop trigger if exists tags_touch on public.tags;
create trigger tags_touch before update on public.tags
for each row execute function public.fra_touch();

-- ===== folders / sections =====
create table if not exists public.folders (
  id          text not null,
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name        text not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  rev         integer not null default 1,
  primary key (user_id, id)
);

create table if not exists public.sections (
  id          text not null,
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name        text not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  rev         integer not null default 1,
  primary key (user_id, id)
);

drop trigger if exists folders_touch on public.folders;
create trigger folders_touch before update on public.folders
for each row execute function public.fra_touch();

drop trigger if exists sections_touch on public.sections;
create trigger sections_touch before update on public.sections
for each row execute function public.fra_touch();

-- ===== settings: prefs + meta لصاحب الحساب =====
create table if not exists public.settings (
  user_id     uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  prefs       jsonb not null default '{}'::jsonb,
  meta        jsonb not null default '{}'::jsonb,
  updated_at  timestamptz not null default now(),
  rev         integer not null default 1
);

drop trigger if exists settings_touch on public.settings;
create trigger settings_touch before update on public.settings
for each row execute function public.fra_touch();

-- ===== tombstones: المحذوف مايرجعش =====
create table if not exists public.tombstones (
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  reel_id     text not null,
  deleted_at  timestamptz not null default now(),
  primary key (user_id, reel_id)
);

create index if not exists tombstones_user_idx on public.tombstones (user_id);

-- ===== conflicts: سجل تعارضات عشان تتراجع بالعين مش بالصمت =====
create table if not exists public.conflicts (
  id          bigserial primary key,
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  reel_id     text not null,
  local_row   jsonb,
  remote_row  jsonb,
  created_at  timestamptz not null default now()
);

create index if not exists conflicts_user_idx on public.conflicts (user_id, created_at desc);
