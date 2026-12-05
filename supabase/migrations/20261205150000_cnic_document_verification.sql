alter table public.lister_verification_documents
  add column if not exists back_storage_path text,
  add column if not exists portrait_storage_path text;

update storage.buckets
set file_size_limit = 20971520,
    allowed_mime_types = array[
      'image/jpeg', 'image/png', 'image/webp', 'image/tiff', 'image/tif',
      'image/bmp', 'image/x-ms-bmp', 'application/pdf'
    ]
where id = 'verification-docs';

create table public.cnic_verifications (
  profile_id uuid primary key references public.profiles (id) on delete cascade,
  cnic_number text not null check (cnic_number ~ '^[0-9]{5}-[0-9]{7}-[0-9]$'),
  -- HMAC-SHA256 is the unique key; it prevents a database-only leak from being
  -- used to enumerate the relatively small CNIC number space.
  cnic_fingerprint text not null unique check (cnic_fingerprint ~ '^[0-9a-f]{64}$'),
  full_name text,
  father_name text,
  date_of_birth text,
  gender text,
  current_address text,
  permanent_address text,
  front_storage_path text not null check (char_length(front_storage_path) between 1 and 500),
  back_storage_path text not null check (char_length(back_storage_path) between 1 and 500),
  portrait_storage_path text not null check (char_length(portrait_storage_path) between 1 and 500),
  verified_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.cnic_verifications enable row level security;
revoke all on public.cnic_verifications from anon, authenticated;
grant select on public.cnic_verifications to authenticated;

create policy cnic_verifications_read_owner_or_admin
  on public.cnic_verifications
  for select to authenticated
  using (profile_id = (select auth.uid()) or (select private.current_user_is_admin()));

-- Keep every saved side and portrait protected from owner-side cleanup. The
-- older policy only protected lister_verification_documents.storage_path.
drop policy if exists verification_docs_delete_own_unreferenced_folder on storage.objects;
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
          where d.dealer_id = (select auth.uid())
            and storage.objects.name in (d.storage_path, d.back_storage_path, d.portrait_storage_path)
        )
        and not exists (
          select 1 from public.cnic_verifications as v
          where v.profile_id = (select auth.uid())
            and storage.objects.name in (v.front_storage_path, v.back_storage_path, v.portrait_storage_path)
        )
      )
    )
  );

create or replace function public.complete_cnic_verification(
  p_profile_id uuid,
  p_cnic_number text,
  p_cnic_fingerprint text,
  p_full_name text,
  p_father_name text,
  p_date_of_birth text,
  p_gender text,
  p_current_address text,
  p_permanent_address text,
  p_front_storage_path text,
  p_back_storage_path text,
  p_portrait_storage_path text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.role() is distinct from 'service_role' then
    raise exception 'Only the verified server workflow can save CNIC results.' using errcode = '42501';
  end if;
  if p_profile_id is null
     or p_cnic_number !~ '^[0-9]{5}-[0-9]{7}-[0-9]$'
     or p_cnic_fingerprint !~ '^[0-9a-f]{64}$' then
    raise exception 'The extracted CNIC number is invalid.' using errcode = '22023';
  end if;
  if (storage.foldername(p_front_storage_path))[1] is distinct from p_profile_id::text
     or (storage.foldername(p_back_storage_path))[1] is distinct from p_profile_id::text
     or (storage.foldername(p_portrait_storage_path))[1] is distinct from p_profile_id::text
     or not exists (select 1 from storage.objects where bucket_id = 'verification-docs' and name = p_front_storage_path)
     or not exists (select 1 from storage.objects where bucket_id = 'verification-docs' and name = p_back_storage_path)
     or not exists (select 1 from storage.objects where bucket_id = 'verification-docs' and name = p_portrait_storage_path) then
    raise exception 'The verified CNIC files are missing from private storage.' using errcode = '22023';
  end if;

  insert into public.cnic_verifications (
    profile_id, cnic_number, cnic_fingerprint, full_name, father_name,
    date_of_birth, gender, current_address, permanent_address,
    front_storage_path, back_storage_path, portrait_storage_path, verified_at
  ) values (
    p_profile_id, p_cnic_number, p_cnic_fingerprint, nullif(btrim(p_full_name), ''),
    nullif(btrim(p_father_name), ''), nullif(btrim(p_date_of_birth), ''),
    nullif(btrim(p_gender), ''), nullif(btrim(p_current_address), ''),
    nullif(btrim(p_permanent_address), ''), p_front_storage_path,
    p_back_storage_path, p_portrait_storage_path, now()
  )
  on conflict (profile_id) do update set
    cnic_number = excluded.cnic_number,
    cnic_fingerprint = excluded.cnic_fingerprint,
    full_name = excluded.full_name,
    father_name = excluded.father_name,
    date_of_birth = excluded.date_of_birth,
    gender = excluded.gender,
    current_address = excluded.current_address,
    permanent_address = excluded.permanent_address,
    front_storage_path = excluded.front_storage_path,
    back_storage_path = excluded.back_storage_path,
    portrait_storage_path = excluded.portrait_storage_path,
    verified_at = excluded.verified_at,
    updated_at = now();

  if exists (select 1 from public.dealers where profile_id = p_profile_id) then
    insert into public.lister_verification_documents (
      dealer_id, storage_path, back_storage_path, portrait_storage_path
    ) values (
      p_profile_id, p_front_storage_path, p_back_storage_path, p_portrait_storage_path
    )
    on conflict (dealer_id) do update set
      storage_path = excluded.storage_path,
      back_storage_path = excluded.back_storage_path,
      portrait_storage_path = excluded.portrait_storage_path,
      updated_at = now();

    update public.dealers
    set cnic_verified = true, updated_at = now()
    where profile_id = p_profile_id;
  end if;
end;
$$;

revoke all on function public.complete_cnic_verification(uuid, text, text, text, text, text, text, text, text, text, text, text)
  from public, anon, authenticated;
grant execute on function public.complete_cnic_verification(uuid, text, text, text, text, text, text, text, text, text, text, text)
  to service_role;

create or replace function public.lister_has_verified_cnic(p_profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.dealers as d
    join public.cnic_verifications as v on v.profile_id = d.profile_id
    where d.profile_id = p_profile_id
      and d.status = 'approved'
      and d.cnic_verified
      and v.verified_at is not null
  )
$$;

revoke all on function public.lister_has_verified_cnic(uuid) from public;
grant execute on function public.lister_has_verified_cnic(uuid) to anon, authenticated;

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
  v_verification public.cnic_verifications%rowtype;
  v_is_verified boolean := false;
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
    where p.id = v_user_id and char_length(btrim(p.full_name)) between 2 and 120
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

  select * into v_verification
  from public.cnic_verifications as v
  where v.profile_id = v_user_id
    and v.front_storage_path = p_verification_document_path
    and v.verified_at is not null;
  v_is_verified := found;
  if not v_is_verified then
    raise exception 'Complete both CNIC document checks before submitting the profile.' using errcode = '22023';
  end if;

  update public.profiles set phone = btrim(p_phone) where id = v_user_id;
  insert into public.dealers (profile_id, business_name, kind, about, status, cnic_verified)
  values (v_user_id, btrim(p_business_name), p_kind, nullif(btrim(p_about), ''), 'approved', v_is_verified);
  insert into public.lister_verification_documents (
    dealer_id, storage_path, back_storage_path, portrait_storage_path
  ) values (
    v_user_id, p_verification_document_path,
    case when v_is_verified then v_verification.back_storage_path else null end,
    case when v_is_verified then v_verification.portrait_storage_path else null end
  );

  insert into public.subscriptions (dealer_id, package_code, status, period_start, period_end)
  values (v_user_id, 'starter', 'active', v_now, v_now + interval '1 month');
  insert into public.dealer_usage (dealer_id, period_start) values (v_user_id, v_now);

  return v_user_id;
end;
$$;

revoke all on function public.create_dealer_profile(text, text, text, text, text) from public, anon;
grant execute on function public.create_dealer_profile(text, text, text, text, text) to authenticated;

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
       join public.lister_verification_documents as doc on doc.dealer_id = d.profile_id
       join public.cnic_verifications as verified on verified.profile_id = d.profile_id
       join storage.objects as front on front.bucket_id = 'verification-docs' and front.name = doc.storage_path
       join storage.objects as back on back.bucket_id = 'verification-docs' and back.name = doc.back_storage_path
       join storage.objects as portrait on portrait.bucket_id = 'verification-docs' and portrait.name = doc.portrait_storage_path
       where d.profile_id = new.dealer_id
         and d.status = 'approved'
         and d.cnic_verified
         and verified.verified_at is not null
         and verified.front_storage_path = doc.storage_path
         and verified.back_storage_path = doc.back_storage_path
         and char_length(btrim(p.full_name)) between 2 and 120
         and btrim(p.phone) ~ '^[+0-9(). -]+$'
         and char_length(regexp_replace(btrim(p.phone), '[^0-9]', '', 'g')) between 7 and 15
         and char_length(btrim(d.business_name)) between 2 and 160
         and char_length(btrim(d.about)) between 20 and 2000
         and (storage.foldername(front.name))[1] = d.profile_id::text
         and (storage.foldername(back.name))[1] = d.profile_id::text
         and (storage.foldername(portrait.name))[1] = d.profile_id::text
     ) then
    raise exception 'Complete your property profile and pass both CNIC document checks before publishing.'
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
