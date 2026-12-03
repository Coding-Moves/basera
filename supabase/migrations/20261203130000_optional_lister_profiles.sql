-- Basera accounts are renters by default. Listing businesses are optional
-- profiles, and agency staff receive scoped access through dealer_members.

alter table public.profiles
  add column is_admin boolean not null default false;

comment on column public.profiles.role is
  'Legacy onboarding value retained for compatibility. Remove it in a later migration after clients stop depending on it; authorization uses is_admin and dealer_members.';
comment on column public.profiles.is_admin is
  'Administrative capability flag. Only existing admins and trusted service roles may change it.';

update public.profiles
set is_admin = true
where role = 'admin'::public.user_role;

alter table public.dealers
  drop constraint dealers_kind_check,
  add constraint dealers_kind_check check (kind in ('owner', 'dealer', 'agency'));

create table public.dealer_members (
  dealer_id uuid not null references public.dealers (profile_id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  role text not null check (role in ('owner', 'agent')),
  created_at timestamptz not null default now(),
  primary key (dealer_id, profile_id),
  check (role <> 'owner' or dealer_id = profile_id)
);

create index dealer_members_profile on public.dealer_members (profile_id, dealer_id);
alter table public.dealer_members enable row level security;

create or replace function private.current_user_is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((
    select p.is_admin
    from public.profiles as p
    where p.id = (select auth.uid())
  ), false)
$$;

create or replace function private.can_manage_dealer(p_dealer_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select auth.uid()) is not null and (
    exists (
      select 1 from public.dealers as d
      where d.profile_id = p_dealer_id and d.profile_id = (select auth.uid())
    )
    or exists (
      select 1 from public.dealer_members as m
      where m.dealer_id = p_dealer_id and m.profile_id = (select auth.uid())
    )
  )
$$;

create or replace function private.current_user_is_agency_owner(p_dealer_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.dealers as d
    where d.profile_id = p_dealer_id
      and d.profile_id = (select auth.uid())
      and d.kind = 'agency'
  )
$$;

create or replace function private.current_dealer_status(p_profile_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select d.status
  from public.dealers as d
  where d.profile_id = p_profile_id
    and (
      (select private.can_manage_dealer(p_profile_id))
      or (select private.current_user_is_admin())
    )
$$;

create or replace function private.current_dealer_cnic_verified(p_profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select d.cnic_verified
  from public.dealers as d
  where d.profile_id = p_profile_id
    and (
      (select private.can_manage_dealer(p_profile_id))
      or (select private.current_user_is_admin())
    )
$$;

create or replace function private.current_listing_status(p_listing_id uuid)
returns public.listing_status
language sql
stable
security definer
set search_path = ''
as $$
  select l.status
  from public.listings as l
  where l.id = p_listing_id
    and (
      (select private.can_manage_dealer(l.dealer_id))
      or (select private.current_user_is_admin())
    )
$$;

create or replace function private.prevent_profile_admin_flag_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.is_admin is distinct from new.is_admin
     and current_user not in ('postgres', 'supabase_admin', 'service_role')
     and not (select private.current_user_is_admin()) then
    raise exception 'Only an admin can change the administrator flag.'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger profiles_protect_admin_flag before update on public.profiles
  for each row execute function private.prevent_profile_admin_flag_change();

-- The legacy role stays readable for compatibility, but authenticated clients
-- can no longer mutate it or use it as an account authorization switch.
drop trigger profiles_protect_role on public.profiles;
drop function private.prevent_profile_role_change();
revoke update on public.profiles from authenticated;
grant update (full_name, phone, avatar_url, is_admin) on public.profiles to authenticated;

create or replace function private.prevent_dealer_review_fields_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (old.status is distinct from new.status
      or old.cnic_verified is distinct from new.cnic_verified)
     and current_user not in ('postgres', 'supabase_admin', 'service_role') then
    raise exception 'Dealer review fields can only be changed through the admin workflow.'
      using errcode = '42501';
  end if;
  if old.kind is distinct from new.kind
     and current_user not in ('postgres', 'supabase_admin', 'service_role')
     and not (select private.current_user_is_admin()) then
    raise exception 'A lister profile type cannot be changed after it is created.'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

create or replace function private.enforce_dealer_member_seats()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_kind text;
  v_seats integer;
  v_members integer;
begin
  select d.kind into v_kind
  from public.dealers as d
  where d.profile_id = new.dealer_id
  for update;

  if not found or v_kind <> 'agency' then
    raise exception 'Only agency lister profiles can have team members.'
      using errcode = '23514';
  end if;

  select p.seats into v_seats
  from public.subscriptions as s
  join public.packages as p on p.code = s.package_code
  where s.dealer_id = new.dealer_id
    and s.status = 'active'
    and s.period_start <= now()
    and s.period_end > now()
  order by s.period_end desc
  limit 1;

  if v_seats is null then
    raise exception 'An active package is required to manage agency seats.'
      using errcode = '23514';
  end if;

  select count(*)::integer into v_members
  from public.dealer_members as m
  where m.dealer_id = new.dealer_id;

  if v_members >= v_seats then
    raise exception 'The active package allows up to % agency members.', v_seats
      using errcode = '23514';
  end if;

  return new;
end;
$$;

create trigger dealer_members_enforce_seats before insert on public.dealer_members
  for each row execute function private.enforce_dealer_member_seats();

create or replace function private.enforce_subscription_member_seats()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_seats integer;
  v_members integer;
begin
  if new.status <> 'active' then
    return new;
  end if;

  perform 1 from public.dealers as d
  where d.profile_id = new.dealer_id
  for update;

  select p.seats into v_seats
  from public.packages as p
  where p.code = new.package_code;
  select count(*)::integer into v_members
  from public.dealer_members as m
  where m.dealer_id = new.dealer_id;

  if v_members > v_seats then
    raise exception 'The package allows % seats, but this profile has % members.', v_seats, v_members
      using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger subscriptions_enforce_member_seats before insert or update
  on public.subscriptions
  for each row execute function private.enforce_subscription_member_seats();

create or replace function private.prevent_agency_owner_membership_delete()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.role = 'owner'
     and pg_trigger_depth() = 1
     and current_user not in ('postgres', 'supabase_admin', 'service_role') then
    raise exception 'The agency owner membership cannot be removed.'
      using errcode = '42501';
  end if;
  return old;
end;
$$;

create trigger dealer_members_protect_owner before delete on public.dealer_members
  for each row execute function private.prevent_agency_owner_membership_delete();

grant execute on function private.current_user_is_admin() to authenticated;
grant execute on function private.can_manage_dealer(uuid) to authenticated;
grant execute on function private.current_user_is_agency_owner(uuid) to authenticated;
revoke all on public.dealer_members from public, anon, authenticated;

drop policy profiles_read_self_or_admin on public.profiles;
drop policy profiles_update_self on public.profiles;
drop policy profiles_read_after_enquiry on public.profiles;
create policy profiles_read_self_or_admin on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select private.current_user_is_admin()));
create policy profiles_read_after_enquiry on public.profiles
  for select to authenticated
  using (
    exists (
      select 1 from public.enquiries as e
      where e.tenant_id = profiles.id
        and (select private.can_manage_dealer(e.dealer_id))
    )
    or (select private.current_user_is_admin())
  );
create policy profiles_update_self on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));
create policy profiles_update_admin on public.profiles
  for update to authenticated
  using ((select private.current_user_is_admin()))
  with check ((select private.current_user_is_admin()));

drop policy dealers_read_approved_or_related on public.dealers;
drop policy dealers_update_own on public.dealers;
drop policy dealers_admin_update on public.dealers;
create policy dealers_read_approved_or_related on public.dealers
  for select to anon, authenticated
  using (
    status = 'approved'
    or (select private.can_manage_dealer(profile_id))
    or (select private.current_user_is_admin())
  );
create policy dealers_admin_update on public.dealers
  for update to authenticated
  using ((select private.current_user_is_admin()))
  with check ((select private.current_user_is_admin()));
create policy dealers_update_own on public.dealers
  for update to authenticated
  using (profile_id = (select auth.uid()))
  with check (profile_id = (select auth.uid()));

drop policy packages_admin_manage on public.packages;
create policy packages_admin_manage on public.packages
  for all to authenticated
  using ((select private.current_user_is_admin()))
  with check ((select private.current_user_is_admin()));

drop policy subscriptions_read_related on public.subscriptions;
drop policy dealer_usage_read_related on public.dealer_usage;
create policy subscriptions_read_related on public.subscriptions
  for select to authenticated
  using (dealer_id = (select auth.uid()) or (select private.current_user_is_admin()));
create policy dealer_usage_read_related on public.dealer_usage
  for select to authenticated
  using (dealer_id = (select auth.uid()) or (select private.current_user_is_admin()));

drop policy payments_read_related on public.payments;
drop policy payments_insert_own_pending on public.payments;
drop policy payments_admin_update on public.payments;
create policy payments_read_related on public.payments
  for select to authenticated
  using (dealer_id = (select auth.uid()) or (select private.current_user_is_admin()));
create policy payments_insert_own_pending on public.payments
  for insert to authenticated
  with check (
    dealer_id = (select auth.uid())
    and status = 'pending'
    and reviewed_by is null
    and reviewed_at is null
    and split_part(receipt_path, '/', 1) = (select auth.uid())::text
  );
create policy payments_admin_update on public.payments
  for update to authenticated
  using ((select private.current_user_is_admin()))
  with check ((select private.current_user_is_admin()));

drop policy areas_admin_manage on public.areas;
create policy areas_admin_manage on public.areas
  for all to authenticated
  using ((select private.current_user_is_admin()))
  with check ((select private.current_user_is_admin()));

drop policy listings_read_active_or_related on public.listings;
drop policy listings_insert_own_draft on public.listings;
drop policy listings_update_own_without_status_change on public.listings;
drop policy listings_delete_own_draft on public.listings;
drop policy listings_admin_manage on public.listings;
create policy listings_read_active_or_related on public.listings
  for select to anon, authenticated
  using (
    status = 'active'
    or (select private.can_manage_dealer(dealer_id))
    or (select private.current_user_is_admin())
  );
create policy listings_insert_own_draft on public.listings
  for insert to authenticated
  with check (
    (select private.can_manage_dealer(dealer_id))
    and status = 'draft'
  );
create policy listings_update_own_without_status_change on public.listings
  for update to authenticated
  using ((select private.can_manage_dealer(dealer_id)))
  with check (
    (select private.can_manage_dealer(dealer_id))
    and status = (select private.current_listing_status(id))
  );
create policy listings_delete_own_draft on public.listings
  for delete to authenticated
  using ((select private.can_manage_dealer(dealer_id)) and status = 'draft');
create policy listings_admin_manage on public.listings
  for all to authenticated
  using ((select private.current_user_is_admin()))
  with check ((select private.current_user_is_admin()));

drop policy private_details_read_owner_or_admin on public.listing_private_details;
drop policy private_details_insert_owner on public.listing_private_details;
drop policy private_details_update_owner on public.listing_private_details;
drop policy private_details_delete_owner on public.listing_private_details;
create policy private_details_read_owner_or_admin on public.listing_private_details
  for select to authenticated
  using (
    exists (select 1 from public.listings as l where l.id = listing_id and (select private.can_manage_dealer(l.dealer_id)))
    or (select private.current_user_is_admin())
  );
create policy private_details_insert_owner on public.listing_private_details
  for insert to authenticated
  with check (exists (select 1 from public.listings as l where l.id = listing_id and (select private.can_manage_dealer(l.dealer_id))));
create policy private_details_update_owner on public.listing_private_details
  for update to authenticated
  using (exists (select 1 from public.listings as l where l.id = listing_id and (select private.can_manage_dealer(l.dealer_id))))
  with check (exists (select 1 from public.listings as l where l.id = listing_id and (select private.can_manage_dealer(l.dealer_id))));
create policy private_details_delete_owner on public.listing_private_details
  for delete to authenticated
  using (exists (select 1 from public.listings as l where l.id = listing_id and (select private.can_manage_dealer(l.dealer_id))));

drop policy listing_photos_read_active_or_related on public.listing_photos;
drop policy listing_photos_insert_owner on public.listing_photos;
drop policy listing_photos_update_owner on public.listing_photos;
drop policy listing_photos_delete_owner on public.listing_photos;
create policy listing_photos_read_active_or_related on public.listing_photos
  for select to anon, authenticated
  using (
    exists (select 1 from public.listings as l where l.id = listing_id and l.status = 'active')
    or exists (select 1 from public.listings as l where l.id = listing_id and (select private.can_manage_dealer(l.dealer_id)))
    or (select private.current_user_is_admin())
  );
create policy listing_photos_insert_owner on public.listing_photos
  for insert to authenticated
  with check (exists (select 1 from public.listings as l where l.id = listing_id and (select private.can_manage_dealer(l.dealer_id))));
create policy listing_photos_update_owner on public.listing_photos
  for update to authenticated
  using (exists (select 1 from public.listings as l where l.id = listing_id and (select private.can_manage_dealer(l.dealer_id))))
  with check (exists (select 1 from public.listings as l where l.id = listing_id and (select private.can_manage_dealer(l.dealer_id))));
create policy listing_photos_delete_owner on public.listing_photos
  for delete to authenticated
  using (exists (select 1 from public.listings as l where l.id = listing_id and (select private.can_manage_dealer(l.dealer_id))));

drop policy capture_metadata_read_owner on public.listing_photo_capture_metadata;
drop policy capture_metadata_insert_owner on public.listing_photo_capture_metadata;
drop policy capture_metadata_update_owner on public.listing_photo_capture_metadata;
drop policy capture_metadata_delete_owner on public.listing_photo_capture_metadata;
create policy capture_metadata_read_owner on public.listing_photo_capture_metadata
  for select to authenticated
  using (exists (
    select 1 from public.listing_photos as p
    join public.listings as l on l.id = p.listing_id
    where p.id = photo_id and (select private.can_manage_dealer(l.dealer_id))
  ) or (select private.current_user_is_admin()));
create policy capture_metadata_insert_owner on public.listing_photo_capture_metadata
  for insert to authenticated
  with check (exists (
    select 1 from public.listing_photos as p
    join public.listings as l on l.id = p.listing_id
    where p.id = photo_id and (select private.can_manage_dealer(l.dealer_id))
  ));
create policy capture_metadata_update_owner on public.listing_photo_capture_metadata
  for update to authenticated
  using (exists (
    select 1 from public.listing_photos as p
    join public.listings as l on l.id = p.listing_id
    where p.id = photo_id and (select private.can_manage_dealer(l.dealer_id))
  ))
  with check (exists (
    select 1 from public.listing_photos as p
    join public.listings as l on l.id = p.listing_id
    where p.id = photo_id and (select private.can_manage_dealer(l.dealer_id))
  ));
create policy capture_metadata_delete_owner on public.listing_photo_capture_metadata
  for delete to authenticated
  using (exists (
    select 1 from public.listing_photos as p
    join public.listings as l on l.id = p.listing_id
    where p.id = photo_id and (select private.can_manage_dealer(l.dealer_id))
  ));

drop policy saved_listings_owner_read on public.saved_listings;
drop policy saved_listings_owner_insert on public.saved_listings;
drop policy saved_listings_owner_delete on public.saved_listings;
create policy saved_listings_owner_read on public.saved_listings
  for select to authenticated using (tenant_id = (select auth.uid()));
create policy saved_listings_owner_insert on public.saved_listings
  for insert to authenticated with check (tenant_id = (select auth.uid()));
create policy saved_listings_owner_delete on public.saved_listings
  for delete to authenticated using (tenant_id = (select auth.uid()));

drop policy visit_slots_read_open on public.visit_slots;
drop policy visit_slots_insert_owner on public.visit_slots;
drop policy visit_slots_update_open_owner on public.visit_slots;
drop policy visit_slots_delete_open_owner on public.visit_slots;
create policy visit_slots_read_open on public.visit_slots
  for select to anon, authenticated
  using (
    (is_booked = false and exists (
      select 1 from public.dealers as d where d.profile_id = dealer_id and d.status = 'approved'
    ))
    or exists (
      select 1 from public.visits as v
      where v.slot_id = visit_slots.id and v.tenant_id = (select auth.uid())
    )
    or (select private.can_manage_dealer(dealer_id))
    or (select private.current_user_is_admin())
  );
create policy visit_slots_insert_owner on public.visit_slots
  for insert to authenticated
  with check ((select private.can_manage_dealer(dealer_id)));
create policy visit_slots_update_open_owner on public.visit_slots
  for update to authenticated
  using ((select private.can_manage_dealer(dealer_id)) and is_booked = false)
  with check ((select private.can_manage_dealer(dealer_id)));
create policy visit_slots_delete_open_owner on public.visit_slots
  for delete to authenticated
  using ((select private.can_manage_dealer(dealer_id)) and is_booked = false);

drop policy visits_read_participants on public.visits;
create policy visits_read_participants on public.visits
  for select to authenticated
  using (
    tenant_id = (select auth.uid())
    or (select private.can_manage_dealer(dealer_id))
    or (select private.current_user_is_admin())
  );

drop policy enquiries_read_participants on public.enquiries;
drop policy enquiries_insert_tenant on public.enquiries;
create policy enquiries_read_participants on public.enquiries
  for select to authenticated
  using (
    tenant_id = (select auth.uid())
    or (select private.can_manage_dealer(dealer_id))
    or (select private.current_user_is_admin())
  );
create policy enquiries_insert_tenant on public.enquiries
  for insert to authenticated
  with check (
    tenant_id = (select auth.uid())
    and not (select private.can_manage_dealer(dealer_id))
    and exists (
      select 1 from public.listings as l
      where l.id = listing_id
        and l.dealer_id = enquiries.dealer_id
        and l.status = 'active'
    )
  );

drop policy reports_read_reporter_or_admin on public.reports;
drop policy reports_insert_own_open on public.reports;
drop policy reports_admin_update on public.reports;
create policy reports_read_reporter_or_admin on public.reports
  for select to authenticated
  using (reporter_id = (select auth.uid()) or (select private.current_user_is_admin()));
create policy reports_insert_own_open on public.reports
  for insert to authenticated
  with check (
    reporter_id = (select auth.uid())
    and status = 'open'
    and exists (
      select 1 from public.listings as l
      where l.id = listing_id
        and l.status = 'active'
        and not (select private.can_manage_dealer(l.dealer_id))
    )
  );
create policy reports_admin_update on public.reports
  for update to authenticated
  using ((select private.current_user_is_admin()))
  with check ((select private.current_user_is_admin()));

drop policy listing_photos_upload_own_listing on storage.objects;
drop policy listing_photos_update_own_listing on storage.objects;
drop policy listing_photos_delete_own_listing on storage.objects;
drop policy receipts_read_owner_or_admin on storage.objects;
create policy listing_photos_upload_own_listing on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'listing-photos'
    and exists (
      select 1 from public.listings as l
      where l.id::text = (storage.foldername(name))[2]
        and l.dealer_id::text = (storage.foldername(name))[1]
        and (select private.can_manage_dealer(l.dealer_id))
    )
  );
create policy listing_photos_update_own_listing on storage.objects
  for update to authenticated
  using (
    bucket_id = 'listing-photos'
    and exists (
      select 1 from public.listings as l
      where l.id::text = (storage.foldername(name))[2]
        and l.dealer_id::text = (storage.foldername(name))[1]
        and (select private.can_manage_dealer(l.dealer_id))
    )
  )
  with check (
    bucket_id = 'listing-photos'
    and exists (
      select 1 from public.listings as l
      where l.id::text = (storage.foldername(name))[2]
        and l.dealer_id::text = (storage.foldername(name))[1]
        and (select private.can_manage_dealer(l.dealer_id))
    )
  );
create policy listing_photos_delete_own_listing on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'listing-photos'
    and exists (
      select 1 from public.listings as l
      where l.id::text = (storage.foldername(name))[2]
        and l.dealer_id::text = (storage.foldername(name))[1]
        and (select private.can_manage_dealer(l.dealer_id))
    )
  );
create policy receipts_read_owner_or_admin on storage.objects
  for select to authenticated
  using (
    bucket_id = 'receipts'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or (select private.current_user_is_admin())
    )
  );

create policy dealer_members_read_related on public.dealer_members
  for select to authenticated
  using (
    profile_id = (select auth.uid())
    or (select private.can_manage_dealer(dealer_id))
    or (select private.current_user_is_admin())
  );
create policy dealer_members_insert_by_agency_owner on public.dealer_members
  for insert to authenticated
  with check (
    role = 'agent'
    and (select private.current_user_is_agency_owner(dealer_id))
  );
create policy dealer_members_delete_by_agency_owner on public.dealer_members
  for delete to authenticated
  using (
    role = 'agent'
    and (select private.current_user_is_agency_owner(dealer_id))
  );
grant select, insert, delete on public.dealer_members to authenticated;

create or replace function public.create_dealer_profile(
  p_business_name text,
  p_kind text,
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
  v_package_code text;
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
  if exists (select 1 from public.dealers as d where d.profile_id = v_user_id) then
    raise exception 'This account already has a lister profile.' using errcode = '23505';
  end if;

  -- Agencies start on the same free package as personal listers. Seat growth
  -- follows the package actually purchased instead of granting paid seats free.
  v_package_code := 'starter';
  insert into public.dealers (profile_id, business_name, kind, about)
  values (v_user_id, trim(p_business_name), p_kind, nullif(trim(p_about), ''));

  insert into public.subscriptions (dealer_id, package_code, status, period_start, period_end)
  values (v_user_id, v_package_code, 'active', v_now, v_now + interval '1 month');

  insert into public.dealer_usage (dealer_id, period_start)
  values (v_user_id, v_now);

  if p_kind = 'agency' then
    insert into public.dealer_members (dealer_id, profile_id, role)
    values (v_user_id, v_user_id, 'owner');
  end if;

  return v_user_id;
end;
$$;

create or replace function public.publish_listing(p_listing_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_dealer_id uuid;
  v_status public.listing_status;
  v_dealer_status text;
  v_period_start timestamptz;
  v_limit integer;
  v_usage public.dealer_usage%rowtype;
  v_photo_count integer;
begin
  if v_user_id is null then
    raise exception 'Sign in before publishing a listing.' using errcode = '42501';
  end if;

  select l.dealer_id, l.status into v_dealer_id, v_status
  from public.listings as l
  where l.id = p_listing_id
    and (select private.can_manage_dealer(l.dealer_id))
  for update;
  if not found or v_status <> 'draft' then
    raise exception 'Only a draft you manage can be published.' using errcode = '42501';
  end if;

  select d.status into v_dealer_status
  from public.dealers as d where d.profile_id = v_dealer_id;
  if v_dealer_status is distinct from 'approved' then
    raise exception 'The lister profile must be approved before publishing.' using errcode = '42501';
  end if;

  select count(*)::integer into v_photo_count
  from public.listing_photos as p where p.listing_id = p_listing_id;
  if v_photo_count < 4 or v_photo_count > 12 then
    raise exception 'A listing needs between four and twelve photos before publishing.' using errcode = '23514';
  end if;

  select s.period_start, p.listings_limit
  into v_period_start, v_limit
  from public.subscriptions as s
  join public.packages as p on p.code = s.package_code
  where s.dealer_id = v_dealer_id
    and s.status = 'active'
    and s.period_start <= now()
    and s.period_end > now()
  order by s.period_end desc
  limit 1
  for update of s;
  if not found then
    raise exception 'There is no active package for this lister profile.' using errcode = '23514';
  end if;

  insert into public.dealer_usage (dealer_id, period_start)
  values (v_dealer_id, v_period_start)
  on conflict (dealer_id, period_start) do nothing;
  select u.* into v_usage
  from public.dealer_usage as u
  where u.dealer_id = v_dealer_id and u.period_start = v_period_start
  for update;
  if v_limit is not null and v_usage.listings_used >= v_limit + v_usage.extra_listings then
    raise exception 'The active package has no listing slots left.' using errcode = '23514';
  end if;

  update public.dealer_usage
  set listings_used = listings_used + 1, updated_at = now()
  where dealer_id = v_dealer_id and period_start = v_period_start;
  update public.listings
  set status = 'active', published_at = now()
  where id = p_listing_id;
end;
$$;

create or replace function public.mark_listing_rented(p_listing_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_dealer_id uuid;
  v_period_start timestamptz;
begin
  update public.listings as l
  set status = 'rented'
  where l.id = p_listing_id
    and l.status = 'active'
    and (select private.can_manage_dealer(l.dealer_id))
  returning l.dealer_id into v_dealer_id;
  if not found then
    raise exception 'Only an active listing you manage can be marked rented.' using errcode = '42501';
  end if;

  select s.period_start into v_period_start
  from public.subscriptions as s
  where s.dealer_id = v_dealer_id and s.status = 'active'
    and s.period_start <= now() and s.period_end > now()
  order by s.period_end desc limit 1;
  if v_period_start is not null then
    update public.dealer_usage
    set listings_used = greatest(0, listings_used - 1), updated_at = now()
    where dealer_id = v_dealer_id and period_start = v_period_start;
  end if;
end;
$$;

create or replace function public.boost_listing(p_listing_id uuid)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_dealer_id uuid;
  v_period_start timestamptz;
  v_limit integer;
  v_usage public.dealer_usage%rowtype;
  v_featured_until timestamptz := now() + interval '7 days';
begin
  select l.dealer_id into v_dealer_id
  from public.listings as l
  join public.dealers as d on d.profile_id = l.dealer_id and d.status = 'approved'
  where l.id = p_listing_id
    and l.status = 'active'
    and (select private.can_manage_dealer(l.dealer_id))
  for update of l;
  if not found then
    raise exception 'Only an active listing from an approved profile can be boosted.' using errcode = '42501';
  end if;

  select s.period_start, p.boosts_limit
  into v_period_start, v_limit
  from public.subscriptions as s
  join public.packages as p on p.code = s.package_code
  where s.dealer_id = v_dealer_id and s.status = 'active'
    and s.period_start <= now() and s.period_end > now()
  order by s.period_end desc limit 1
  for update of s;
  if not found then
    raise exception 'There is no active package for this lister profile.' using errcode = '23514';
  end if;

  insert into public.dealer_usage (dealer_id, period_start)
  values (v_dealer_id, v_period_start)
  on conflict (dealer_id, period_start) do nothing;
  select u.* into v_usage from public.dealer_usage as u
  where u.dealer_id = v_dealer_id and u.period_start = v_period_start
  for update;
  if v_usage.boosts_used >= v_limit + v_usage.extra_boosts then
    raise exception 'The active package has no boosts left.' using errcode = '23514';
  end if;

  update public.dealer_usage
  set boosts_used = boosts_used + 1, updated_at = now()
  where dealer_id = v_dealer_id and period_start = v_period_start;
  update public.listings set featured_until = v_featured_until where id = p_listing_id;
  return v_featured_until;
end;
$$;

create or replace function public.book_visit(
  p_slot_id uuid,
  p_listing_id uuid,
  p_note text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_dealer_id uuid;
  v_listing_dealer_id uuid;
  v_visit_id uuid;
begin
  if v_user_id is null then
    raise exception 'Sign in before booking a visit.' using errcode = '42501';
  end if;

  select s.dealer_id into v_dealer_id
  from public.visit_slots as s
  where s.id = p_slot_id and s.is_booked = false and s.starts_at > now()
  for update;
  if not found then
    raise exception 'That visit slot is no longer available.' using errcode = '23505';
  end if;

  select l.dealer_id into v_listing_dealer_id
  from public.listings as l
  join public.dealers as d on d.profile_id = l.dealer_id and d.status = 'approved'
  where l.id = p_listing_id and l.status = 'active'
  for update of l;
  if not found or v_listing_dealer_id <> v_dealer_id then
    raise exception 'The listing and visit slot do not match.' using errcode = '23514';
  end if;
  if (select private.can_manage_dealer(v_listing_dealer_id)) then
    raise exception 'You cannot book a visit for a listing you manage.' using errcode = '42501';
  end if;

  update public.visit_slots set is_booked = true where id = p_slot_id;
  insert into public.visits (listing_id, tenant_id, dealer_id, slot_id, note)
  values (p_listing_id, v_user_id, v_dealer_id, p_slot_id, nullif(trim(p_note), ''))
  returning id into v_visit_id;
  insert into public.enquiries (listing_id, dealer_id, tenant_id, kind)
  values (p_listing_id, v_dealer_id, v_user_id, 'visit');
  return v_visit_id;
end;
$$;

create or replace function public.respond_to_visit(p_visit_id uuid, p_status public.visit_status)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_slot_id uuid;
begin
  if p_status is null or p_status not in ('confirmed'::public.visit_status, 'declined'::public.visit_status) then
    raise exception 'A visit can only be confirmed or declined here.' using errcode = '22023';
  end if;

  update public.visits as v
  set status = p_status
  where v.id = p_visit_id
    and v.status = 'pending'
    and (select private.can_manage_dealer(v.dealer_id))
  returning v.slot_id into v_slot_id;
  if not found then
    raise exception 'That pending visit is not available to this lister team.' using errcode = '42501';
  end if;
  if p_status = 'declined' then
    update public.visit_slots set is_booked = false where id = v_slot_id;
  end if;
end;
$$;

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
  update public.dealers
  set status = case when p_approve then 'approved' else 'suspended' end,
      cnic_verified = p_approve
  where profile_id = p_dealer_id;
  if not found then
    raise exception 'Lister profile not found.' using errcode = 'P0002';
  end if;
end;
$$;

create or replace function public.approve_payment(p_payment_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_payment public.payments%rowtype;
  v_price integer;
  v_period_start timestamptz;
begin
  if not (select private.current_user_is_admin()) then
    raise exception 'Only an admin can approve payments.' using errcode = '42501';
  end if;

  select * into v_payment from public.payments where id = p_payment_id for update;
  if not found or v_payment.status <> 'pending' then
    raise exception 'That pending payment was not found.' using errcode = 'P0002';
  end if;

  if v_payment.kind = 'package' then
    select price_month into v_price from public.packages where code = v_payment.package_code;
    if v_payment.amount <> v_price * (case when v_payment.period_months = 12 then 10 else 1 end) then
      raise exception 'The payment amount does not match the selected package.' using errcode = '23514';
    end if;
    update public.subscriptions set status = 'expired'
    where dealer_id = v_payment.dealer_id and status = 'active';
    v_period_start := now();
    insert into public.subscriptions (dealer_id, package_code, status, period_start, period_end)
    values (v_payment.dealer_id, v_payment.package_code, 'active', v_period_start,
      v_period_start + make_interval(months => v_payment.period_months));
    insert into public.dealer_usage (dealer_id, period_start) values (v_payment.dealer_id, v_period_start);
  else
    select s.period_start into v_period_start
    from public.subscriptions as s
    where s.dealer_id = v_payment.dealer_id and s.status = 'active'
      and s.period_start <= now() and s.period_end > now()
    order by s.period_end desc limit 1
    for update;
    if not found then
      raise exception 'The lister profile needs an active package before buying extras.' using errcode = '23514';
    end if;
    insert into public.dealer_usage (dealer_id, period_start)
    values (v_payment.dealer_id, v_period_start)
    on conflict (dealer_id, period_start) do nothing;
    if v_payment.kind = 'extra_listing' then
      if v_payment.amount <> 400 * v_payment.quantity then
        raise exception 'The payment amount does not match the listing extras.' using errcode = '23514';
      end if;
      update public.dealer_usage
      set extra_listings = extra_listings + v_payment.quantity, updated_at = now()
      where dealer_id = v_payment.dealer_id and period_start = v_period_start;
    elsif v_payment.kind = 'extra_boost' then
      if v_payment.amount <> 300 * v_payment.quantity then
        raise exception 'The payment amount does not match the boost extras.' using errcode = '23514';
      end if;
      update public.dealer_usage
      set extra_boosts = extra_boosts + v_payment.quantity, updated_at = now()
      where dealer_id = v_payment.dealer_id and period_start = v_period_start;
    end if;
  end if;

  update public.payments
  set status = 'approved', reviewed_by = (select auth.uid()), reviewed_at = now(), review_note = null
  where id = p_payment_id;
end;
$$;

create or replace function public.reject_payment(p_payment_id uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (select private.current_user_is_admin()) then
    raise exception 'Only an admin can reject payments.' using errcode = '42501';
  end if;
  if nullif(trim(p_reason), '') is null then
    raise exception 'Add a short reason for rejecting the payment.' using errcode = '22023';
  end if;
  update public.payments
  set status = 'rejected', reviewed_by = (select auth.uid()), reviewed_at = now(),
      review_note = left(trim(p_reason), 1000)
  where id = p_payment_id and status = 'pending';
  if not found then
    raise exception 'That pending payment was not found.' using errcode = 'P0002';
  end if;
end;
$$;

-- Keep the listing editor introduced on main working after the legacy role
-- helper is removed. Agency members operate within their dealer-owned paths.
create or replace function public.update_listing(
  p_listing_id uuid,
  p_listing jsonb,
  p_address_line text,
  p_photos jsonb
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_dealer_id uuid;
  v_status public.listing_status;
  v_photo_count integer;
  v_path text;
  v_photo jsonb;
  v_photo_id uuid;
  v_sort integer;
  v_lat double precision;
  v_lng double precision;
  v_captured_at timestamptz;
  v_path_prefix text;
begin
  if v_user_id is null then
    raise exception 'Sign in before editing a listing.' using errcode = '42501';
  end if;

  select l.dealer_id, l.status into v_dealer_id, v_status
  from public.listings as l
  where l.id = p_listing_id
    and (select private.can_manage_dealer(l.dealer_id))
  for update;
  if not found or v_status not in ('draft', 'active') then
    raise exception 'Only a draft or active listing you manage can be edited.' using errcode = '42501';
  end if;
  v_path_prefix := v_dealer_id::text || '/' || p_listing_id::text || '/';

  if p_listing is null or jsonb_typeof(p_listing) is distinct from 'object' then
    raise exception 'Listing details are missing.' using errcode = '22023';
  end if;
  if p_photos is null or jsonb_typeof(p_photos) is distinct from 'array' then
    raise exception 'Choose between four and twelve home photos.' using errcode = '22023';
  end if;
  v_photo_count := jsonb_array_length(p_photos);
  if v_photo_count < 4 or v_photo_count > 12 then
    raise exception 'A listing needs between four and twelve photos.' using errcode = '23514';
  end if;
  if p_address_line is null or char_length(trim(p_address_line)) not between 4 and 300 then
    raise exception 'Enter a private street address between 4 and 300 characters.' using errcode = '22023';
  end if;

  if (select count(distinct item.value ->> 'path') from jsonb_array_elements(p_photos) as item) <> v_photo_count then
    raise exception 'A photo cannot be included more than once.' using errcode = '23505';
  end if;

  for v_photo in select item.value from jsonb_array_elements(p_photos) as item loop
    v_path := v_photo ->> 'path';
    if v_path is null or left(v_path, char_length(v_path_prefix)) <> v_path_prefix then
      raise exception 'Each photo must belong to this listing.' using errcode = '42501';
    end if;
    if not exists (
      select 1 from storage.objects as o
      where o.bucket_id = 'listing-photos' and o.name = v_path
    ) then
      raise exception 'Upload each photo before saving the listing.' using errcode = '22023';
    end if;
  end loop;

  update public.listings
  set title = trim(p_listing ->> 'title'),
      type = (p_listing ->> 'type')::public.property_type,
      area_id = (p_listing ->> 'area_id')::uuid,
      rent = (p_listing ->> 'rent')::integer,
      advance = (p_listing ->> 'advance')::integer,
      beds = (p_listing ->> 'beds')::smallint,
      baths = (p_listing ->> 'baths')::smallint,
      size_text = nullif(trim(p_listing ->> 'size_text'), ''),
      furnishing = (p_listing ->> 'furnishing')::public.furnishing,
      amenities = array(select jsonb_array_elements_text(coalesce(p_listing -> 'amenities', '[]'::jsonb))),
      about = nullif(trim(p_listing ->> 'about'), '')
  where id = p_listing_id and dealer_id = v_dealer_id;

  insert into public.listing_private_details (listing_id, address_line)
  values (p_listing_id, trim(p_address_line))
  on conflict (listing_id) do update
  set address_line = excluded.address_line, updated_at = now();

  delete from public.listing_photos as lp
  where lp.listing_id = p_listing_id
    and not exists (
      select 1 from jsonb_array_elements(p_photos) as item
      where item.value ->> 'path' = lp.path
    );
  update public.listing_photos set sort = sort + 100 where listing_id = p_listing_id;

  for v_photo, v_sort in
    select item.value, (item.ordinality - 1)::integer
    from jsonb_array_elements(p_photos) with ordinality as item
    order by item.ordinality
  loop
    v_path := v_photo ->> 'path';
    select lp.id into v_photo_id
    from public.listing_photos as lp
    where lp.listing_id = p_listing_id and lp.path = v_path;
    if found then
      update public.listing_photos set sort = v_sort where id = v_photo_id;
    else
      insert into public.listing_photos (listing_id, path, sort)
      values (p_listing_id, v_path, v_sort)
      returning id into v_photo_id;
    end if;

    if nullif(v_photo ->> 'lat', '') is not null and nullif(v_photo ->> 'lng', '') is not null then
      v_lat := (v_photo ->> 'lat')::double precision;
      v_lng := (v_photo ->> 'lng')::double precision;
      v_captured_at := nullif(v_photo ->> 'captured_at', '')::timestamptz;
      insert into public.listing_photo_capture_metadata (photo_id, lat, lng, captured_at)
      values (v_photo_id, v_lat, v_lng, v_captured_at)
      on conflict (photo_id) do update
      set lat = excluded.lat, lng = excluded.lng, captured_at = excluded.captured_at;
    end if;
  end loop;
end;
$$;
revoke all on function public.update_listing(uuid, jsonb, text, jsonb) from public, anon;
grant execute on function public.update_listing(uuid, jsonb, text, jsonb) to authenticated;

-- Contact requests are available to every signed-in account; agency members
-- cannot contact the public on a listing their own team manages.
create or replace function public.request_listing_contact(
  p_listing_id uuid,
  p_kind public.enquiry_kind,
  p_phone text
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_dealer_id uuid;
  v_phone text;
begin
  if v_user_id is null then
    raise exception 'Sign in before contacting this lister.' using errcode = '42501';
  end if;
  if p_kind is null or p_kind not in ('call', 'whatsapp') then
    raise exception 'Choose a call or WhatsApp request.' using errcode = '22023';
  end if;
  if p_phone is null or char_length(trim(p_phone)) not between 7 and 32 or trim(p_phone) !~ '^[+0-9() -]{7,32}$' then
    raise exception 'Enter a valid phone number to share with this lister.' using errcode = '22023';
  end if;

  select l.dealer_id into v_dealer_id
  from public.listings as l
  where l.id = p_listing_id and l.status = 'active';
  if not found then
    raise exception 'This home is no longer available.' using errcode = 'P0002';
  end if;
  if (select private.can_manage_dealer(v_dealer_id)) then
    raise exception 'You cannot contact yourself about a listing you manage.' using errcode = '42501';
  end if;

  select nullif(trim(p.phone), '') into v_phone
  from public.profiles as p where p.id = v_dealer_id;
  if v_phone is null then
    raise exception 'This lister has not added a contact number yet.' using errcode = 'P0002';
  end if;

  update public.profiles set phone = trim(p_phone) where id = v_user_id;
  insert into public.enquiries (listing_id, dealer_id, tenant_id, kind)
  values (p_listing_id, v_dealer_id, v_user_id, p_kind);
  return v_phone;
end;
$$;
revoke all on function public.request_listing_contact(uuid, public.enquiry_kind, text) from public, anon;
grant execute on function public.request_listing_contact(uuid, public.enquiry_kind, text) to authenticated;

drop function public.set_initial_role(public.user_role);
drop function private.current_user_role();
