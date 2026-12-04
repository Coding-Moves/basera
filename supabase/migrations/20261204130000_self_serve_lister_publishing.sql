-- Homeowners can publish without staff approval. Keep the existing status
-- column for legacy records and suspended-account controls.

-- Remove the older profile-creation overload so new signups go through the
-- owner-only, contact-phone flow below.
drop function if exists public.create_dealer_profile(text, text, text);

update public.dealers
set status = 'approved', updated_at = now()
where status = 'pending' and kind = 'owner';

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
  if p_kind is distinct from 'owner' then
    raise exception 'Only homeowners can create a listing profile in this version.' using errcode = '22023';
  end if;
  if nullif(trim(p_business_name), '') is null or char_length(trim(p_business_name)) not between 2 and 160 then
    raise exception 'Profile name must contain 2 to 160 characters.' using errcode = '22023';
  end if;
  if nullif(trim(p_phone), '') is null or char_length(trim(p_phone)) > 32 then
    raise exception 'Enter a valid contact phone number.' using errcode = '22023';
  end if;
  if p_verification_document_path is not null and (
    (storage.foldername(p_verification_document_path))[1] is distinct from v_user_id::text
    or not exists (
      select 1 from storage.objects as o
      where o.bucket_id = 'verification-docs'
        and o.name = p_verification_document_path
        and (storage.foldername(o.name))[1] = v_user_id::text
    )
  ) then
    raise exception 'Upload your own CNIC photo before submitting the profile.' using errcode = '22023';
  end if;
  if exists (select 1 from public.dealers as d where d.profile_id = v_user_id) then
    raise exception 'This account already has a lister profile.' using errcode = '23505';
  end if;

  update public.profiles set phone = trim(p_phone) where id = v_user_id;
  insert into public.dealers (profile_id, business_name, kind, about, status)
  values (v_user_id, trim(p_business_name), p_kind, nullif(trim(p_about), ''), 'approved');

  if p_verification_document_path is not null then
    insert into public.lister_verification_documents (dealer_id, storage_path)
    values (v_user_id, p_verification_document_path);
  end if;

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
