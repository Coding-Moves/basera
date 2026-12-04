-- Public lister cards use only non-sensitive columns; CNIC state and file paths
-- are excluded from the public column grant.
revoke select on public.dealers from anon, authenticated;
grant select (
  profile_id,
  business_name,
  kind,
  status,
  about,
  response_minutes,
  created_at,
  updated_at
) on public.dealers to anon, authenticated;

drop policy verification_docs_delete_own_pending_folder on storage.objects;
create policy verification_docs_delete_own_unreferenced_folder
  on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'verification-docs'
    and (
      (select private.current_user_is_admin())
      or (
        (storage.foldername(name))[1] = (select auth.uid())::text
        and not exists (
          select 1 from public.lister_verification_documents as d
          where d.dealer_id = (select auth.uid()) and d.storage_path = storage.objects.name
        )
      )
    )
  );

create or replace function public.create_dealer_profile(
  p_business_name text,
  p_kind text,
  p_phone text,
  p_verification_document_path text default null,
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
  if p_kind is null or p_kind not in ('owner', 'dealer') then
    raise exception 'Choose homeowner or property dealer.' using errcode = '22023';
  end if;
  if nullif(btrim(p_business_name), '') is null or char_length(btrim(p_business_name)) not between 2 and 160 then
    raise exception 'Profile name must contain 2 to 160 characters.' using errcode = '22023';
  end if;
  if not exists (
    select 1 from public.profiles as p
    where p.id = v_user_id
      and char_length(btrim(p.full_name)) between 2 and 120
  ) then
    raise exception 'Enter your full name using 2 to 120 characters before creating a lister profile.' using errcode = '22023';
  end if;
  if nullif(btrim(p_phone), '') is null
     or char_length(btrim(p_phone)) > 32
     or btrim(p_phone) !~ '^[+0-9(). -]+$'
     or char_length(regexp_replace(btrim(p_phone), '[^0-9]', '', 'g')) not between 7 and 15 then
    raise exception 'Enter a valid contact phone number.' using errcode = '22023';
  end if;
  if nullif(btrim(p_about), '') is null or char_length(btrim(p_about)) not between 20 and 2000 then
    raise exception 'Add an introduction using 20 to 2,000 characters.' using errcode = '22023';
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

  update public.profiles set phone = btrim(p_phone) where id = v_user_id;
  insert into public.dealers (profile_id, business_name, kind, about, status)
  values (v_user_id, btrim(p_business_name), p_kind, nullif(btrim(p_about), ''), 'approved');
  insert into public.lister_verification_documents (dealer_id, storage_path)
  values (v_user_id, p_verification_document_path);

  insert into public.subscriptions (dealer_id, package_code, status, period_start, period_end)
  values (v_user_id, 'starter', 'active', v_now, v_now + interval '1 month');
  insert into public.dealer_usage (dealer_id, period_start) values (v_user_id, v_now);

  return v_user_id;
end;
$$;

revoke all on function public.create_dealer_profile(text, text, text, text, text) from public, anon;
grant execute on function public.create_dealer_profile(text, text, text, text, text) to authenticated;

create or replace function public.update_my_profile(
  p_full_name text,
  p_phone text,
  p_business_name text default null,
  p_about text default null
)
returns void
language plpgsql
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_has_lister boolean;
begin
  if v_user_id is null then
    raise exception 'Sign in to update your profile.' using errcode = '42501';
  end if;
  if nullif(btrim(p_full_name), '') is null or char_length(btrim(p_full_name)) not between 2 and 120 then
    raise exception 'Enter your full name using 2 to 120 characters.' using errcode = '22023';
  end if;

  select exists (
    select 1 from public.dealers as d where d.profile_id = v_user_id
  ) into v_has_lister;

  if v_has_lister then
    if nullif(btrim(p_business_name), '') is null
       or char_length(btrim(p_business_name)) not between 2 and 160 then
      raise exception 'Enter a profile name using 2 to 160 characters.' using errcode = '22023';
    end if;
    if nullif(btrim(p_phone), '') is null
       or char_length(btrim(p_phone)) > 32
       or btrim(p_phone) !~ '^[+0-9(). -]+$'
       or char_length(regexp_replace(btrim(p_phone), '[^0-9]', '', 'g')) not between 7 and 15 then
      raise exception 'Enter a valid contact phone number.' using errcode = '22023';
    end if;
    if nullif(btrim(p_about), '') is null or char_length(btrim(p_about)) not between 20 and 2000 then
      raise exception 'Add an introduction using 20 to 2,000 characters.' using errcode = '22023';
    end if;
  end if;

  update public.profiles
  set full_name = nullif(btrim(p_full_name), ''),
      phone = nullif(btrim(p_phone), '')
  where id = v_user_id;
  if not found then
    raise exception 'Your profile could not be found.' using errcode = 'P0002';
  end if;

  if v_has_lister then
    update public.dealers
    set business_name = btrim(p_business_name),
        about = btrim(p_about)
    where profile_id = v_user_id;
  end if;
end;
$$;

revoke all on function public.update_my_profile(text, text, text, text) from public, anon;
grant execute on function public.update_my_profile(text, text, text, text) to authenticated;

create or replace function public.save_my_lister_verification_document(p_verification_document_path text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
begin
  if v_user_id is null then
    raise exception 'Sign in before updating your CNIC photo.' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.dealers as d where d.profile_id = v_user_id
  ) then
    raise exception 'Create a homeowner or property dealer profile first.' using errcode = '42501';
  end if;
  if not exists (
    select 1
    from public.profiles as p
    join public.dealers as d on d.profile_id = p.id
    where p.id = v_user_id
      and nullif(btrim(p.full_name), '') is not null
      and nullif(btrim(p.phone), '') is not null
      and nullif(btrim(d.business_name), '') is not null
      and char_length(btrim(d.about)) between 20 and 2000
  ) then
    raise exception 'Complete your name, contact phone, profile name, and introduction before adding your CNIC photo.' using errcode = '22023';
  end if;
  if p_verification_document_path is null
     or (storage.foldername(p_verification_document_path))[1] is distinct from v_user_id::text
     or not exists (
       select 1 from storage.objects as o
       where o.bucket_id = 'verification-docs'
         and o.name = p_verification_document_path
         and (storage.foldername(o.name))[1] = v_user_id::text
     ) then
    raise exception 'Upload your own CNIC photo before saving it.' using errcode = '22023';
  end if;

  insert into public.lister_verification_documents (dealer_id, storage_path)
  values (v_user_id, p_verification_document_path)
  on conflict (dealer_id) do update set
    storage_path = excluded.storage_path,
    updated_at = now();

  update public.dealers
  set cnic_verified = false, updated_at = now()
  where profile_id = v_user_id and cnic_verified;
end;
$$;

revoke all on function public.save_my_lister_verification_document(text) from public, anon;
grant execute on function public.save_my_lister_verification_document(text) to authenticated;

create or replace function private.require_complete_lister_profile_for_publish()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'active'
     and old.status is distinct from 'active'
     and not exists (
       select 1
       from public.dealers as d
       join public.profiles as p on p.id = d.profile_id
       join public.lister_verification_documents as v on v.dealer_id = d.profile_id
       join storage.objects as o
         on o.bucket_id = 'verification-docs' and o.name = v.storage_path
       where d.profile_id = new.dealer_id
         and d.status = 'approved'
         and char_length(btrim(p.full_name)) between 2 and 120
         and btrim(p.phone) ~ '^[+0-9(). -]+$'
         and char_length(regexp_replace(btrim(p.phone), '[^0-9]', '', 'g')) between 7 and 15
         and char_length(btrim(d.business_name)) between 2 and 160
         and char_length(btrim(d.about)) between 20 and 2000
         and (storage.foldername(o.name))[1] = d.profile_id::text
     ) then
    raise exception 'Complete your property profile before publishing. Add your full name, contact phone, public name, introduction, and private CNIC photo.'
      using errcode = '23514';
  end if;
  return new;
end;
$$;

drop trigger if exists listings_require_complete_lister_profile on public.listings;
create trigger listings_require_complete_lister_profile
  before update of status on public.listings
  for each row execute function private.require_complete_lister_profile_for_publish();

revoke all on function private.require_complete_lister_profile_for_publish() from public, anon, authenticated;
