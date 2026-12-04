-- One-time setup for the "Your shots" wall. Paste this whole file into
-- Supabase → SQL Editor → Run. Safe to re-run.
--
-- The limits below are enforced by Supabase itself, not by the website, so
-- nobody can get around them by editing the page:
--   * 25 MB per file
--   * photos and short videos only
--   * 40 files total — after that, uploads are refused until you delete some
--   * anyone can delete a file (the site has a delete button); nobody can
--     replace one
-- 40 × 25 MB = 1 GB, which is the free plan's storage. Free projects have no
-- card on file and stop rather than bill you if you go over.

-- The bucket: public so the site can show the files without signing in.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'brews',
  'brews',
  true,
  25 * 1024 * 1024,
  array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif',
        'video/mp4', 'video/quicktime', 'video/webm']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Counts files in the bucket. security definer so the upload policy can count
-- without tripping over its own row-level security.
create or replace function public.brews_count()
returns bigint
language sql
stable
security definer
set search_path = ''
as $$
  select count(*) from storage.objects where bucket_id = 'brews'
$$;

-- Change the 40 here to raise or lower the cap.
drop policy if exists "brews: anyone can upload, up to the cap" on storage.objects;
create policy "brews: anyone can upload, up to the cap"
on storage.objects for insert
to anon
with check (bucket_id = 'brews' and public.brews_count() < 40);

-- Lets the site list what's in the bucket. No update policy exists, so
-- visitors can't replace a file.
drop policy if exists "brews: anyone can list" on storage.objects;
create policy "brews: anyone can list"
on storage.objects for select
to anon
using (bucket_id = 'brews');

-- Lets anyone delete a file from the wall. Drop this policy to make deleting
-- dashboard-only again.
drop policy if exists "brews: anyone can delete" on storage.objects;
create policy "brews: anyone can delete"
on storage.objects for delete
to anon
using (bucket_id = 'brews');
