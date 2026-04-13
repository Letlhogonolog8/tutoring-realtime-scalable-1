-- Priority 1 hardening: roles, realtime, and payment-proof support

-- ============================================================================
-- ROLE FUNCTIONS
-- ============================================================================

create or replace function public.is_admin()
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  return exists (
    select 1
    from public.user_roles
    where user_id = auth.uid()
      and role in ('admin', 'super_admin')
  ) or exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role in ('admin', 'super_admin')
  );
end;
$$;

create or replace function public.get_user_role()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text;
begin
  select role
  into v_role
  from public.user_roles
  where user_id = auth.uid()
  limit 1;

  if v_role is not null then
    return v_role;
  end if;

  select role
  into v_role
  from public.profiles
  where id = auth.uid()
  limit 1;

  return coalesce(v_role, 'user');
end;
$$;

grant execute on function public.is_admin() to authenticated;
grant execute on function public.get_user_role() to authenticated;

-- ============================================================================
-- PAYMENT UPDATE POLICY HARDENING
-- ============================================================================

drop policy if exists "Users can update pending payments" on public.payments;
create policy "Users can update pending payments"
  on public.payments
  for update
  to authenticated
  using (auth.uid() = user_id and status = 'pending')
  with check (auth.uid() = user_id and status = 'pending');

drop policy if exists "Admins can update all payments" on public.payments;
create policy "Admins can update all payments"
  on public.payments
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ============================================================================
-- DOCUMENTS POLICY HARDENING
-- ============================================================================

drop policy if exists "Users can insert their own documents" on public.documents;
create policy "Users can insert their own documents"
  on public.documents
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Admins can view all documents" on public.documents;
create policy "Admins can view all documents"
  on public.documents
  for select
  to authenticated
  using (public.is_admin());

drop policy if exists "Admins can update all documents" on public.documents;
create policy "Admins can update all documents"
  on public.documents
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ============================================================================
-- STORAGE POLICY HARDENING
-- ============================================================================

drop policy if exists "Authenticated users can upload documents" on storage.objects;
create policy "Authenticated users can upload documents"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can view their own files" on storage.objects;
create policy "Users can view their own files"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can update their own files" on storage.objects;
create policy "Users can update their own files"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can delete their own files" on storage.objects;
create policy "Users can delete their own files"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Admins can view all files" on storage.objects;
create policy "Admins can view all files"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'documents'
    and public.is_admin()
  );

-- ============================================================================
-- REALTIME TABLES
-- ============================================================================

alter table public.bookings replica identity full;
alter table public.payments replica identity full;
alter table public.contact_messages replica identity full;
alter table public.documents replica identity full;
alter table public.profiles replica identity full;

do $$
begin
  begin
    alter publication supabase_realtime add table public.bookings;
  exception when duplicate_object then null;
  end;

  begin
    alter publication supabase_realtime add table public.payments;
  exception when duplicate_object then null;
  end;

  begin
    alter publication supabase_realtime add table public.contact_messages;
  exception when duplicate_object then null;
  end;

  begin
    alter publication supabase_realtime add table public.documents;
  exception when duplicate_object then null;
  end;

  begin
    alter publication supabase_realtime add table public.profiles;
  exception when duplicate_object then null;
  end;
end $$;
