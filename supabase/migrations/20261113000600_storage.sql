-- Private storage buckets and policies (spec section 11).
-- Objects are never updated or deleted by the app: no update/delete policies.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('receipts', 'receipts', false, 5242880,
    array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']),
  ('bill-statements', 'bill-statements', false, 10485760,
    array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']),
  ('house-assets', 'house-assets', false, 2097152,
    array['image/jpeg', 'image/png', 'image/webp']);

-- Receipts: read by the folder owner or an admin; upload to own folder, or any folder for admins.
create policy receipts_select on storage.objects
  for select to authenticated
  using (
    bucket_id = 'receipts'
    and (select public.is_active_occupant())
    and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_admin()))
  );

create policy receipts_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'receipts'
    and (select public.is_active_occupant())
    and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_admin()))
  );

-- Bill statements: read by active occupants, upload by admins.
create policy bill_statements_select on storage.objects
  for select to authenticated
  using (bucket_id = 'bill-statements' and (select public.is_active_occupant()));

create policy bill_statements_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'bill-statements' and (select public.is_admin()));

-- House assets (payment QR): read by active occupants, upload by admins.
create policy house_assets_select on storage.objects
  for select to authenticated
  using (bucket_id = 'house-assets' and (select public.is_active_occupant()));

create policy house_assets_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'house-assets' and (select public.is_admin()));

-- Existence check for later security definer RPCs. Not granted to any client role.
create function private.object_exists(p_bucket text, p_path text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from storage.objects o
    where o.bucket_id = p_bucket and o.name = p_path
  )
$$;
