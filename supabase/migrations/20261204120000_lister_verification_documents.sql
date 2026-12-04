create table public.lister_verification_documents (
  dealer_id uuid primary key references public.dealers (profile_id) on delete cascade,
  storage_path text not null check (char_length(storage_path) between 1 and 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.lister_verification_documents enable row level security;
revoke all on public.lister_verification_documents from anon, authenticated;
grant select on public.lister_verification_documents to authenticated;

create policy lister_verification_documents_read_owner_or_admin
  on public.lister_verification_documents
  for select to authenticated
  using (dealer_id = (select auth.uid()) or (select private.current_user_is_admin()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('verification-docs', 'verification-docs', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy verification_docs_read_owner_or_admin
  on storage.objects
  for select to authenticated
  using (
    bucket_id = 'verification-docs'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or (select private.current_user_is_admin())
    )
  );

create policy verification_docs_upload_own_folder
  on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'verification-docs'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy verification_docs_delete_own_pending_folder
  on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'verification-docs'
    and (
      (select private.current_user_is_admin())
      or (
        (storage.foldername(name))[1] = (select auth.uid())::text
        and not exists (
          select 1 from public.dealers as d
          where d.profile_id = (select auth.uid()) and d.status = 'approved'
        )
      )
    )
  );

create or replace function public.create_dealer_profile(
  p_business_name text,
  p_kind text,
  p_phone text,
  p_verification_document_path text,
  p_about text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_now timestamptz := now();
begin
  if v_user_id is null then
    raise exception 'Sign in before creating a lister profile.' using errcode = '42501';
  end if;
  if p_kind is null or p_kind not in ('owner', 'dealer', 'agency') then
    raise exception 'Choose owner, dealer, or agency.' using errcode = '22023';
  end if;
  if nullif(trim(p_business_name), '') is null or char_length(trim(p_business_name)) not between 2 and 160 then
    raise exception 'Profile name must contain 2 to 160 characters.' using errcode = '22023';
  end if;
  if nullif(trim(p_phone), '') is null or char_length(trim(p_phone)) > 32 then
    raise exception 'Enter a valid contact phone number.' using errcode = '22023';
  end if;
  if p_verification_document_path is null
     or (storage.foldername(p_verification_document_path))[1] is distinct from v_user_id::text
     or not exists (
       select 1 from storage.objects as o
       where o.bucket_id = 'verification-docs'
         and o.name = p_verification_document_path
         and (storage.foldername(o.name))[1] = v_user_id::text
     ) then
    raise exception 'Upload your own CNIC photo before submitting the profile.' using errcode = '22023';
  end if;
  if exists (select 1 from public.dealers as d where d.profile_id = v_user_id) then
    raise exception 'This account already has a lister profile.' using errcode = '23505';
  end if;

  update public.profiles set phone = trim(p_phone) where id = v_user_id;
  insert into public.dealers (profile_id, business_name, kind, about)
  values (v_user_id, trim(p_business_name), p_kind, nullif(trim(p_about), ''));
  insert into public.lister_verification_documents (dealer_id, storage_path)
  values (v_user_id, p_verification_document_path);

  insert into public.subscriptions (dealer_id, package_code, status, period_start, period_end)
  values (v_user_id, 'starter', 'active', v_now, v_now + interval '1 month');
  insert into public.dealer_usage (dealer_id, period_start) values (v_user_id, v_now);

  if p_kind = 'agency' then
    insert into public.dealer_members (dealer_id, profile_id, role)
    values (v_user_id, v_user_id, 'owner');
  end if;

  return v_user_id;
end;
$$;

revoke all on function public.create_dealer_profile(text, text, text, text, text) from public, anon;
grant execute on function public.create_dealer_profile(text, text, text, text, text) to authenticated;

create or replace function public.update_lister_verification(
  p_phone text,
  p_verification_document_path text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
begin
  if v_user_id is null then
    raise exception 'Sign in before updating lister verification.' using errcode = '42501';
  end if;
  if nullif(trim(p_phone), '') is null or char_length(trim(p_phone)) > 32 then
    raise exception 'Enter a valid contact phone number.' using errcode = '22023';
  end if;
  if p_verification_document_path is null
     or (storage.foldername(p_verification_document_path))[1] is distinct from v_user_id::text
     or not exists (
       select 1 from storage.objects as o
       where o.bucket_id = 'verification-docs'
         and o.name = p_verification_document_path
         and (storage.foldername(o.name))[1] = v_user_id::text
     ) then
    raise exception 'Upload your own CNIC photo before submitting the profile.' using errcode = '22023';
  end if;

  update public.dealers
  set updated_at = now()
  where profile_id = v_user_id and status = 'pending';
  if not found then
    raise exception 'Only a pending lister profile can update its verification photo.' using errcode = '42501';
  end if;

  update public.profiles set phone = trim(p_phone) where id = v_user_id;
  insert into public.lister_verification_documents (dealer_id, storage_path)
  values (v_user_id, p_verification_document_path)
  on conflict (dealer_id) do update set
    storage_path = excluded.storage_path,
    updated_at = now();
end;
$$;

revoke all on function public.update_lister_verification(text, text) from public, anon;
grant execute on function public.update_lister_verification(text, text) to authenticated;

create or replace function public.review_dealer(p_dealer_id uuid, p_approve boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (select private.current_user_is_admin()) then
    raise exception 'Only an admin can review lister profiles.' using errcode = '42501';
  end if;
  if p_approve is null then
    raise exception 'Choose whether to approve or suspend the lister profile.' using errcode = '22023';
  end if;
  if p_approve and not exists (
    select 1
    from public.lister_verification_documents as d
    join storage.objects as o
      on o.bucket_id = 'verification-docs' and o.name = d.storage_path
    where d.dealer_id = p_dealer_id
      and (storage.foldername(o.name))[1] = p_dealer_id::text
  ) then
    raise exception 'The lister must submit a private CNIC photo before approval.' using errcode = '23514';
  end if;

  update public.dealers
  set status = case when p_approve then 'approved' else 'suspended' end,
      cnic_verified = p_approve
  where profile_id = p_dealer_id;
  if not found then
    raise exception 'Lister profile not found.' using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function public.review_dealer(uuid, boolean) from public, anon;
grant execute on function public.review_dealer(uuid, boolean) to authenticated;
