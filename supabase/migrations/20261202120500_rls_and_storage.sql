create or replace function private.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = ''
as $$
  select p.role
  from public.profiles as p
  where p.id = (select auth.uid())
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
    and (p_profile_id = (select auth.uid()) or (select private.current_user_role()) = 'admin')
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
    and (p_profile_id = (select auth.uid()) or (select private.current_user_role()) = 'admin')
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
    and (l.dealer_id = (select auth.uid()) or (select private.current_user_role()) = 'admin')
$$;

create or replace function private.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create or replace function private.prevent_profile_role_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.role is distinct from new.role
     and current_user not in ('postgres', 'supabase_admin', 'service_role') then
    raise exception 'Profile roles can only be changed through approved server workflows.'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

create or replace function private.prevent_dealer_review_fields_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (old.status is distinct from new.status or old.cnic_verified is distinct from new.cnic_verified)
     and current_user not in ('postgres', 'supabase_admin', 'service_role') then
    raise exception 'Dealer review fields can only be changed through the admin workflow.'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

create or replace function private.prevent_listing_system_fields_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (old.dealer_id is distinct from new.dealer_id
      or old.status is distinct from new.status
      or old.featured_until is distinct from new.featured_until
      or old.views is distinct from new.views
      or old.published_at is distinct from new.published_at)
     and current_user not in ('postgres', 'supabase_admin', 'service_role') then
    raise exception 'Listing status and counters can only be changed through approved workflows.'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

create or replace function private.prevent_slot_booking_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (old.dealer_id is distinct from new.dealer_id or old.is_booked is distinct from new.is_booked)
     and current_user not in ('postgres', 'supabase_admin', 'service_role') then
    raise exception 'Slot ownership and booking state can only be changed through visit workflows.'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

create or replace function private.prevent_payment_review_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (old.status is distinct from new.status
      or old.reviewed_by is distinct from new.reviewed_by
      or old.reviewed_at is distinct from new.reviewed_at)
     and current_user not in ('postgres', 'supabase_admin', 'service_role') then
    raise exception 'Payment review fields can only be changed through the admin workflow.'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

create or replace function private.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger auth_user_created_profile
  after insert on auth.users
  for each row execute function private.create_profile_for_new_user();

create trigger profiles_touch_updated_at before update on public.profiles
  for each row execute function private.touch_updated_at();
create trigger profiles_protect_role before update on public.profiles
  for each row execute function private.prevent_profile_role_change();
create trigger dealers_touch_updated_at before update on public.dealers
  for each row execute function private.touch_updated_at();
create trigger dealers_protect_review_fields before update on public.dealers
  for each row execute function private.prevent_dealer_review_fields_change();
create trigger listings_touch_updated_at before update on public.listings
  for each row execute function private.touch_updated_at();
create trigger listings_protect_system_fields before update on public.listings
  for each row execute function private.prevent_listing_system_fields_change();
create trigger visit_slots_protect_booking_state before update on public.visit_slots
  for each row execute function private.prevent_slot_booking_change();
create trigger visits_touch_updated_at before update on public.visits
  for each row execute function private.touch_updated_at();

alter table public.profiles enable row level security;
alter table public.dealers enable row level security;
alter table public.packages enable row level security;
alter table public.subscriptions enable row level security;
alter table public.dealer_usage enable row level security;
alter table public.payments enable row level security;
alter table public.areas enable row level security;
alter table public.listings enable row level security;
alter table public.listing_private_details enable row level security;
alter table public.listing_photos enable row level security;
alter table public.listing_photo_capture_metadata enable row level security;
alter table public.saved_listings enable row level security;
alter table public.visit_slots enable row level security;
alter table public.visits enable row level security;
alter table public.enquiries enable row level security;
alter table public.reports enable row level security;
alter table public.listing_views enable row level security;

grant usage on schema private to authenticated;
grant execute on function private.current_user_role() to authenticated;
grant execute on function private.current_dealer_status(uuid) to authenticated;
grant execute on function private.current_dealer_cnic_verified(uuid) to authenticated;
grant execute on function private.current_listing_status(uuid) to authenticated;
revoke all on schema private from public, anon;

create policy profiles_read_self_or_admin on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select private.current_user_role()) = 'admin');
create policy profiles_update_self on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy dealers_read_approved_or_related on public.dealers
  for select to anon, authenticated
  using (
    status = 'approved'
    or profile_id = (select auth.uid())
    or (select private.current_user_role()) = 'admin'
  );
create policy dealers_insert_own_pending on public.dealers
  for insert to authenticated
  with check (
    profile_id = (select auth.uid())
    and status = 'pending'
    and cnic_verified = false
    and (select private.current_user_role()) = 'dealer'
  );
create policy dealers_update_own on public.dealers
  for update to authenticated
  using (profile_id = (select auth.uid()))
  with check (
    profile_id = (select auth.uid())
    and status = (select private.current_dealer_status((select auth.uid())))
    and cnic_verified = (select private.current_dealer_cnic_verified((select auth.uid())))
  );
create policy dealers_admin_update on public.dealers
  for update to authenticated
  using ((select private.current_user_role()) = 'admin')
  with check ((select private.current_user_role()) = 'admin');

create policy packages_read_all on public.packages
  for select to anon, authenticated using (true);
create policy packages_admin_manage on public.packages
  for all to authenticated
  using ((select private.current_user_role()) = 'admin')
  with check ((select private.current_user_role()) = 'admin');

create policy subscriptions_read_related on public.subscriptions
  for select to authenticated
  using (dealer_id = (select auth.uid()) or (select private.current_user_role()) = 'admin');
create policy dealer_usage_read_related on public.dealer_usage
  for select to authenticated
  using (dealer_id = (select auth.uid()) or (select private.current_user_role()) = 'admin');

create policy payments_read_related on public.payments
  for select to authenticated
  using (dealer_id = (select auth.uid()) or (select private.current_user_role()) = 'admin');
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
  using ((select private.current_user_role()) = 'admin')
  with check ((select private.current_user_role()) = 'admin');

create policy areas_read_all on public.areas
  for select to anon, authenticated using (true);
create policy areas_admin_manage on public.areas
  for all to authenticated
  using ((select private.current_user_role()) = 'admin')
  with check ((select private.current_user_role()) = 'admin');

create policy listings_read_active_or_related on public.listings
  for select to anon, authenticated
  using (
    status = 'active'
    or dealer_id = (select auth.uid())
    or (select private.current_user_role()) = 'admin'
  );
create policy listings_insert_own_draft on public.listings
  for insert to authenticated
  with check (
    dealer_id = (select auth.uid())
    and status = 'draft'
    and (select private.current_user_role()) = 'dealer'
  );
create policy listings_update_own_without_status_change on public.listings
  for update to authenticated
  using (dealer_id = (select auth.uid()))
  with check (
    dealer_id = (select auth.uid())
    and status = (select private.current_listing_status(id))
  );
create policy listings_delete_own_draft on public.listings
  for delete to authenticated
  using (dealer_id = (select auth.uid()) and status = 'draft');
create policy listings_admin_manage on public.listings
  for all to authenticated
  using ((select private.current_user_role()) = 'admin')
  with check ((select private.current_user_role()) = 'admin');

create policy private_details_read_owner_or_admin on public.listing_private_details
  for select to authenticated
  using (
    exists (select 1 from public.listings l where l.id = listing_id and l.dealer_id = (select auth.uid()))
    or (select private.current_user_role()) = 'admin'
  );
create policy private_details_insert_owner on public.listing_private_details
  for insert to authenticated
  with check (exists (select 1 from public.listings l where l.id = listing_id and l.dealer_id = (select auth.uid())));
create policy private_details_update_owner on public.listing_private_details
  for update to authenticated
  using (exists (select 1 from public.listings l where l.id = listing_id and l.dealer_id = (select auth.uid())))
  with check (exists (select 1 from public.listings l where l.id = listing_id and l.dealer_id = (select auth.uid())));
create policy private_details_delete_owner on public.listing_private_details
  for delete to authenticated
  using (exists (select 1 from public.listings l where l.id = listing_id and l.dealer_id = (select auth.uid())));

create policy listing_photos_read_active_or_related on public.listing_photos
  for select to anon, authenticated
  using (
    exists (select 1 from public.listings l where l.id = listing_id and l.status = 'active')
    or exists (select 1 from public.listings l where l.id = listing_id and l.dealer_id = (select auth.uid()))
    or (select private.current_user_role()) = 'admin'
  );
create policy listing_photos_insert_owner on public.listing_photos
  for insert to authenticated
  with check (exists (select 1 from public.listings l where l.id = listing_id and l.dealer_id = (select auth.uid())));
create policy listing_photos_update_owner on public.listing_photos
  for update to authenticated
  using (exists (select 1 from public.listings l where l.id = listing_id and l.dealer_id = (select auth.uid())))
  with check (exists (select 1 from public.listings l where l.id = listing_id and l.dealer_id = (select auth.uid())));
create policy listing_photos_delete_owner on public.listing_photos
  for delete to authenticated
  using (exists (select 1 from public.listings l where l.id = listing_id and l.dealer_id = (select auth.uid())));

create policy capture_metadata_read_owner on public.listing_photo_capture_metadata
  for select to authenticated
  using (exists (
    select 1 from public.listing_photos p
    join public.listings l on l.id = p.listing_id
    where p.id = photo_id and l.dealer_id = (select auth.uid())
  ) or (select private.current_user_role()) = 'admin');
create policy capture_metadata_insert_owner on public.listing_photo_capture_metadata
  for insert to authenticated
  with check (exists (
    select 1 from public.listing_photos p
    join public.listings l on l.id = p.listing_id
    where p.id = photo_id and l.dealer_id = (select auth.uid())
  ));
create policy capture_metadata_update_owner on public.listing_photo_capture_metadata
  for update to authenticated
  using (exists (
    select 1 from public.listing_photos p
    join public.listings l on l.id = p.listing_id
    where p.id = photo_id and l.dealer_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.listing_photos p
    join public.listings l on l.id = p.listing_id
    where p.id = photo_id and l.dealer_id = (select auth.uid())
  ));
create policy capture_metadata_delete_owner on public.listing_photo_capture_metadata
  for delete to authenticated
  using (exists (
    select 1 from public.listing_photos p
    join public.listings l on l.id = p.listing_id
    where p.id = photo_id and l.dealer_id = (select auth.uid())
  ));

create policy saved_listings_owner_read on public.saved_listings
  for select to authenticated using (tenant_id = (select auth.uid()));
create policy saved_listings_owner_insert on public.saved_listings
  for insert to authenticated
  with check (tenant_id = (select auth.uid()) and (select private.current_user_role()) = 'tenant');
create policy saved_listings_owner_delete on public.saved_listings
  for delete to authenticated using (tenant_id = (select auth.uid()));

create policy visit_slots_read_open on public.visit_slots
  for select to anon, authenticated
  using (
    (is_booked = false and exists (
      select 1 from public.dealers d where d.profile_id = dealer_id and d.status = 'approved'
    ))
    or dealer_id = (select auth.uid())
    or (select private.current_user_role()) = 'admin'
  );
create policy visit_slots_insert_owner on public.visit_slots
  for insert to authenticated
  with check (dealer_id = (select auth.uid()) and (select private.current_user_role()) = 'dealer');
create policy visit_slots_update_open_owner on public.visit_slots
  for update to authenticated
  using (dealer_id = (select auth.uid()) and is_booked = false)
  with check (dealer_id = (select auth.uid()));
create policy visit_slots_delete_open_owner on public.visit_slots
  for delete to authenticated
  using (dealer_id = (select auth.uid()) and is_booked = false);

create policy visits_read_participants on public.visits
  for select to authenticated
  using (
    tenant_id = (select auth.uid())
    or dealer_id = (select auth.uid())
    or (select private.current_user_role()) = 'admin'
  );

create policy enquiries_read_participants on public.enquiries
  for select to authenticated
  using (
    tenant_id = (select auth.uid())
    or dealer_id = (select auth.uid())
    or (select private.current_user_role()) = 'admin'
  );
create policy enquiries_insert_tenant on public.enquiries
  for insert to authenticated
  with check (
    tenant_id = (select auth.uid())
    and (select private.current_user_role()) = 'tenant'
    and exists (
      select 1 from public.listings l
      where l.id = listing_id and l.dealer_id = enquiries.dealer_id and l.status = 'active'
    )
  );

create policy reports_read_reporter_or_admin on public.reports
  for select to authenticated
  using (reporter_id = (select auth.uid()) or (select private.current_user_role()) = 'admin');
create policy reports_insert_own_open on public.reports
  for insert to authenticated
  with check (
    reporter_id = (select auth.uid())
    and status = 'open'
    and exists (select 1 from public.listings l where l.id = listing_id and l.status = 'active')
  );
create policy reports_admin_update on public.reports
  for update to authenticated
  using ((select private.current_user_role()) = 'admin')
  with check ((select private.current_user_role()) = 'admin');

-- No client policy is granted for listing_views. Only the service-role RPC writes it.

grant select on public.dealers, public.packages, public.areas, public.listings,
  public.listing_photos, public.visit_slots, public.active_listings to anon, authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update on public.dealers to authenticated;
grant select, insert, update, delete on public.packages, public.areas to authenticated;
grant select on public.subscriptions, public.dealer_usage to authenticated;
grant select, insert, update on public.payments to authenticated;
grant select, insert, update, delete on public.listings, public.listing_private_details,
  public.listing_photos, public.listing_photo_capture_metadata, public.saved_listings,
  public.visit_slots to authenticated;
grant select on public.visits to authenticated;
grant select, insert on public.enquiries to authenticated;
grant select, insert, update on public.reports to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('listing-photos', 'listing-photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('receipts', 'receipts', false, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create policy listing_photos_upload_own_listing on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'listing-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (
      select 1 from public.listings l
      where l.id::text = (storage.foldername(name))[2]
        and l.dealer_id = (select auth.uid())
    )
  );
create policy listing_photos_update_own_listing on storage.objects
  for update to authenticated
  using (
    bucket_id = 'listing-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'listing-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
create policy listing_photos_delete_own_listing on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'listing-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy receipts_read_owner_or_admin on storage.objects
  for select to authenticated
  using (
    bucket_id = 'receipts'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or (select private.current_user_role()) = 'admin'
    )
  );
create policy receipts_upload_own_folder on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'receipts'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
create policy receipts_update_own_folder on storage.objects
  for update to authenticated
  using (bucket_id = 'receipts' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'receipts' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy receipts_delete_own_folder on storage.objects
  for delete to authenticated
  using (bucket_id = 'receipts' and (storage.foldername(name))[1] = (select auth.uid())::text);
