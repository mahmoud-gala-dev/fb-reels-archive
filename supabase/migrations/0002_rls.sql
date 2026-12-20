-- أرشيف ريلز — RLS (0002)
-- التطبيق مستخدم واحد، بس السياسات متعمولة على مستوى الصف: كل صف بيتقرا/يتكتب
-- بس لما user_id = auth.uid(). مفيش استثناء ومفيش "authenticated" لوحدها.

alter table public.reels      enable row level security;
alter table public.articles   enable row level security;
alter table public.tags       enable row level security;
alter table public.folders    enable row level security;
alter table public.sections   enable row level security;
alter table public.settings   enable row level security;
alter table public.tombstones enable row level security;
alter table public.conflicts  enable row level security;

-- reels
drop policy if exists reels_select on public.reels;
create policy reels_select on public.reels for select using (user_id = auth.uid());
drop policy if exists reels_insert on public.reels;
create policy reels_insert on public.reels for insert with check (user_id = auth.uid());
drop policy if exists reels_update on public.reels;
create policy reels_update on public.reels for update using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists reels_delete on public.reels;
create policy reels_delete on public.reels for delete using (user_id = auth.uid());

-- articles
drop policy if exists articles_select on public.articles;
create policy articles_select on public.articles for select using (user_id = auth.uid());
drop policy if exists articles_insert on public.articles;
create policy articles_insert on public.articles for insert with check (user_id = auth.uid());
drop policy if exists articles_update on public.articles;
create policy articles_update on public.articles for update using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists articles_delete on public.articles;
create policy articles_delete on public.articles for delete using (user_id = auth.uid());

-- tags
drop policy if exists tags_select on public.tags;
create policy tags_select on public.tags for select using (user_id = auth.uid());
drop policy if exists tags_insert on public.tags;
create policy tags_insert on public.tags for insert with check (user_id = auth.uid());
drop policy if exists tags_update on public.tags;
create policy tags_update on public.tags for update using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists tags_delete on public.tags;
create policy tags_delete on public.tags for delete using (user_id = auth.uid());

-- folders
drop policy if exists folders_select on public.folders;
create policy folders_select on public.folders for select using (user_id = auth.uid());
drop policy if exists folders_insert on public.folders;
create policy folders_insert on public.folders for insert with check (user_id = auth.uid());
drop policy if exists folders_update on public.folders;
create policy folders_update on public.folders for update using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists folders_delete on public.folders;
create policy folders_delete on public.folders for delete using (user_id = auth.uid());

-- sections
drop policy if exists sections_select on public.sections;
create policy sections_select on public.sections for select using (user_id = auth.uid());
drop policy if exists sections_insert on public.sections;
create policy sections_insert on public.sections for insert with check (user_id = auth.uid());
drop policy if exists sections_update on public.sections;
create policy sections_update on public.sections for update using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists sections_delete on public.sections;
create policy sections_delete on public.sections for delete using (user_id = auth.uid());

-- settings
drop policy if exists settings_select on public.settings;
create policy settings_select on public.settings for select using (user_id = auth.uid());
drop policy if exists settings_insert on public.settings;
create policy settings_insert on public.settings for insert with check (user_id = auth.uid());
drop policy if exists settings_update on public.settings;
create policy settings_update on public.settings for update using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists settings_delete on public.settings;
create policy settings_delete on public.settings for delete using (user_id = auth.uid());

-- tombstones
drop policy if exists tombstones_select on public.tombstones;
create policy tombstones_select on public.tombstones for select using (user_id = auth.uid());
drop policy if exists tombstones_insert on public.tombstones;
create policy tombstones_insert on public.tombstones for insert with check (user_id = auth.uid());
drop policy if exists tombstones_delete on public.tombstones;
create policy tombstones_delete on public.tombstones for delete using (user_id = auth.uid());

-- conflicts
drop policy if exists conflicts_select on public.conflicts;
create policy conflicts_select on public.conflicts for select using (user_id = auth.uid());
drop policy if exists conflicts_insert on public.conflicts;
create policy conflicts_insert on public.conflicts for insert with check (user_id = auth.uid());
drop policy if exists conflicts_delete on public.conflicts;
create policy conflicts_delete on public.conflicts for delete using (user_id = auth.uid());
