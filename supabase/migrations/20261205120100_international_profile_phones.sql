-- Store lister contact numbers in a consistent international (E.164) format.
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
  if nullif(btrim(p_phone), '') is null or btrim(p_phone) !~ '^[+][1-9][0-9]{6,14}$' then
    raise exception 'Enter a valid international contact phone number.' using errcode = '22023';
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
  if nullif(btrim(p_phone), '') is null or btrim(p_phone) !~ '^[+][1-9][0-9]{6,14}$' then
    raise exception 'Enter a valid international contact phone number.' using errcode = '22023';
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

  update public.profiles set phone = btrim(p_phone) where id = v_user_id;
  insert into public.lister_verification_documents (dealer_id, storage_path)
  values (v_user_id, p_verification_document_path)
  on conflict (dealer_id) do update set
    storage_path = excluded.storage_path,
    updated_at = now();
end;
$$;

revoke all on function public.update_lister_verification(text, text) from public, anon;
grant execute on function public.update_lister_verification(text, text) to authenticated;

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

  if nullif(btrim(p_phone), '') is not null and btrim(p_phone) !~ '^[+][1-9][0-9]{6,14}$' then
    raise exception 'Enter a valid international contact phone number.' using errcode = '22023';
  end if;

  if v_has_lister then
    if nullif(btrim(p_business_name), '') is null
       or char_length(btrim(p_business_name)) not between 2 and 160 then
      raise exception 'Enter a profile name using 2 to 160 characters.' using errcode = '22023';
    end if;
    if nullif(btrim(p_phone), '') is null then
      raise exception 'Enter a valid international contact phone number.' using errcode = '22023';
    end if;
    if nullif(btrim(p_about), '') is null or char_length(btrim(p_about)) not between 20 and 2000 then
      raise exception 'Add at least 20 characters about your homes so renters know what to expect.' using errcode = '22023';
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
