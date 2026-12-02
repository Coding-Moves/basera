create or replace function public.set_initial_role(p_role public.user_role)
returns public.user_role
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role public.user_role;
begin
  if p_role is null or p_role not in ('tenant'::public.user_role, 'dealer'::public.user_role) then
    raise exception 'Choose tenant or dealer.' using errcode = '22023';
  end if;

  update public.profiles
  set role = p_role
  where id = (select auth.uid()) and role is null
  returning role into v_role;

  if v_role is null then
    raise exception 'The profile is missing or already has a role.' using errcode = '23514';
  end if;

  return v_role;
end;
$$;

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
begin
  if v_user_id is null or (select private.current_user_role()) is distinct from 'dealer' then
    raise exception 'Only a signed-in dealer can create a dealer profile.' using errcode = '42501';
  end if;
  if p_kind is null or p_kind not in ('dealer', 'owner') then
    raise exception 'Dealer kind must be dealer or owner.' using errcode = '22023';
  end if;
  if exists (select 1 from public.dealers where profile_id = v_user_id) then
    raise exception 'A dealer profile already exists for this account.' using errcode = '23505';
  end if;

  insert into public.dealers (profile_id, business_name, kind, about)
  values (v_user_id, trim(p_business_name), p_kind, nullif(trim(p_about), ''));

  insert into public.subscriptions (dealer_id, package_code, status, period_start, period_end)
  values (v_user_id, 'starter', 'active', v_now, v_now + interval '1 month');

  insert into public.dealer_usage (dealer_id, period_start)
  values (v_user_id, v_now);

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
  v_status public.listing_status;
  v_dealer_status text;
  v_period_start timestamptz;
  v_limit integer;
  v_usage public.dealer_usage%rowtype;
  v_photo_count integer;
begin
  if v_user_id is null or (select private.current_user_role()) is distinct from 'dealer' then
    raise exception 'Only a signed-in dealer can publish a listing.' using errcode = '42501';
  end if;

  select d.status into v_dealer_status
  from public.dealers d where d.profile_id = v_user_id;
  if v_dealer_status is distinct from 'approved' then
    raise exception 'The dealer account must be approved before publishing.' using errcode = '42501';
  end if;

  select l.status into v_status
  from public.listings l
  where l.id = p_listing_id and l.dealer_id = v_user_id
  for update;
  if not found or v_status <> 'draft' then
    raise exception 'Only your draft listings can be published.' using errcode = '42501';
  end if;

  select count(*)::integer into v_photo_count
  from public.listing_photos p where p.listing_id = p_listing_id;
  if v_photo_count < 4 or v_photo_count > 12 then
    raise exception 'A listing needs between four and twelve photos before publishing.' using errcode = '23514';
  end if;

  select s.period_start, p.listings_limit
  into v_period_start, v_limit
  from public.subscriptions s
  join public.packages p on p.code = s.package_code
  where s.dealer_id = v_user_id
    and s.status = 'active'
    and s.period_start <= now()
    and s.period_end > now()
  order by s.period_end desc
  limit 1
  for update of s;
  if not found then
    raise exception 'There is no active package for this dealer.' using errcode = '23514';
  end if;

  insert into public.dealer_usage (dealer_id, period_start)
  values (v_user_id, v_period_start)
  on conflict (dealer_id, period_start) do nothing;

  select u.* into v_usage
  from public.dealer_usage u
  where u.dealer_id = v_user_id and u.period_start = v_period_start
  for update;

  if v_limit is not null and v_usage.listings_used >= v_limit + v_usage.extra_listings then
    raise exception 'The active package has no listing slots left.' using errcode = '23514';
  end if;

  update public.dealer_usage
  set listings_used = listings_used + 1, updated_at = now()
  where dealer_id = v_user_id and period_start = v_period_start;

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
  v_user_id uuid := (select auth.uid());
  v_period_start timestamptz;
begin
  if v_user_id is null or (select private.current_user_role()) is distinct from 'dealer' then
    raise exception 'Only a signed-in dealer can update a listing.' using errcode = '42501';
  end if;

  update public.listings
  set status = 'rented'
  where id = p_listing_id and dealer_id = v_user_id and status = 'active';
  if not found then
    raise exception 'Only your active listings can be marked rented.' using errcode = '42501';
  end if;

  select s.period_start into v_period_start
  from public.subscriptions s
  where s.dealer_id = v_user_id and s.status = 'active'
    and s.period_start <= now() and s.period_end > now()
  order by s.period_end desc limit 1;

  if v_period_start is not null then
    update public.dealer_usage
    set listings_used = greatest(0, listings_used - 1), updated_at = now()
    where dealer_id = v_user_id and period_start = v_period_start;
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
  v_user_id uuid := (select auth.uid());
  v_period_start timestamptz;
  v_limit integer;
  v_usage public.dealer_usage%rowtype;
  v_featured_until timestamptz := now() + interval '7 days';
begin
  if v_user_id is null or (select private.current_user_role()) is distinct from 'dealer' then
    raise exception 'Only a signed-in dealer can boost a listing.' using errcode = '42501';
  end if;
  if (select d.status from public.dealers d where d.profile_id = v_user_id) is distinct from 'approved' then
    raise exception 'The dealer account must be approved before boosting.' using errcode = '42501';
  end if;

  perform 1 from public.listings l
  where l.id = p_listing_id and l.dealer_id = v_user_id and l.status = 'active'
  for update;
  if not found then
    raise exception 'Only your active listings can be boosted.' using errcode = '42501';
  end if;

  select s.period_start, p.boosts_limit
  into v_period_start, v_limit
  from public.subscriptions s
  join public.packages p on p.code = s.package_code
  where s.dealer_id = v_user_id and s.status = 'active'
    and s.period_start <= now() and s.period_end > now()
  order by s.period_end desc limit 1
  for update of s;
  if not found then
    raise exception 'There is no active package for this dealer.' using errcode = '23514';
  end if;

  insert into public.dealer_usage (dealer_id, period_start)
  values (v_user_id, v_period_start)
  on conflict (dealer_id, period_start) do nothing;
  select u.* into v_usage from public.dealer_usage u
  where u.dealer_id = v_user_id and u.period_start = v_period_start
  for update;

  if v_usage.boosts_used >= v_limit + v_usage.extra_boosts then
    raise exception 'The active package has no boosts left.' using errcode = '23514';
  end if;

  update public.dealer_usage
  set boosts_used = boosts_used + 1, updated_at = now()
  where dealer_id = v_user_id and period_start = v_period_start;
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
  if v_user_id is null or (select private.current_user_role()) is distinct from 'tenant' then
    raise exception 'Only a signed-in tenant can book a visit.' using errcode = '42501';
  end if;

  select s.dealer_id into v_dealer_id
  from public.visit_slots s
  where s.id = p_slot_id and s.is_booked = false and s.starts_at > now()
  for update;
  if not found then
    raise exception 'That visit slot is no longer available.' using errcode = '23505';
  end if;

  select l.dealer_id into v_listing_dealer_id
  from public.listings l
  join public.dealers d on d.profile_id = l.dealer_id and d.status = 'approved'
  where l.id = p_listing_id and l.status = 'active'
  for update of l;
  if not found or v_listing_dealer_id <> v_dealer_id then
    raise exception 'The listing and visit slot do not match.' using errcode = '23514';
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
  v_user_id uuid := (select auth.uid());
  v_slot_id uuid;
begin
  if v_user_id is null or (select private.current_user_role()) is distinct from 'dealer' then
    raise exception 'Only a dealer can respond to a visit.' using errcode = '42501';
  end if;
  if p_status is null or p_status not in ('confirmed'::public.visit_status, 'declined'::public.visit_status) then
    raise exception 'A visit can only be confirmed or declined here.' using errcode = '22023';
  end if;

  update public.visits
  set status = p_status
  where id = p_visit_id and dealer_id = v_user_id and status = 'pending'
  returning slot_id into v_slot_id;
  if not found then
    raise exception 'That pending visit is not available to this dealer.' using errcode = '42501';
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
  if (select private.current_user_role()) is distinct from 'admin' then
    raise exception 'Only an admin can review dealers.' using errcode = '42501';
  end if;
  if p_approve is null then
    raise exception 'Choose whether to approve or suspend the dealer.' using errcode = '22023';
  end if;
  update public.dealers
  set status = case when p_approve then 'approved' else 'suspended' end,
      cnic_verified = p_approve
  where profile_id = p_dealer_id;
  if not found then
    raise exception 'Dealer profile not found.' using errcode = 'P0002';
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
  if (select private.current_user_role()) is distinct from 'admin' then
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

    update public.subscriptions
    set status = 'expired'
    where dealer_id = v_payment.dealer_id and status = 'active';
    v_period_start := now();
    insert into public.subscriptions (dealer_id, package_code, status, period_start, period_end)
    values (
      v_payment.dealer_id, v_payment.package_code, 'active', v_period_start,
      v_period_start + make_interval(months => v_payment.period_months)
    );
    insert into public.dealer_usage (dealer_id, period_start)
    values (v_payment.dealer_id, v_period_start);
  else
    select s.period_start into v_period_start
    from public.subscriptions s
    where s.dealer_id = v_payment.dealer_id and s.status = 'active'
      and s.period_start <= now() and s.period_end > now()
    order by s.period_end desc limit 1
    for update;
    if not found then
      raise exception 'The dealer needs an active package before buying extras.' using errcode = '23514';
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
  if (select private.current_user_role()) is distinct from 'admin' then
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

create or replace function public.increment_views(p_listing_id uuid, p_viewer_key uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_added boolean := false;
begin
  if p_viewer_key is null then
    return false;
  end if;

  insert into public.listing_views (listing_id, viewer_key)
  select l.id, p_viewer_key from public.listings l
  where l.id = p_listing_id and l.status = 'active'
  on conflict (listing_id, viewer_key) do nothing;
  v_added := found;

  if v_added then
    update public.listings set views = views + 1 where id = p_listing_id and status = 'active';
  end if;
  return v_added;
end;
$$;

revoke all on function public.set_initial_role(public.user_role) from public, anon;
revoke all on function public.create_dealer_profile(text, text, text) from public, anon;
revoke all on function public.publish_listing(uuid) from public, anon;
revoke all on function public.mark_listing_rented(uuid) from public, anon;
revoke all on function public.boost_listing(uuid) from public, anon;
revoke all on function public.book_visit(uuid, uuid, text) from public, anon;
revoke all on function public.respond_to_visit(uuid, public.visit_status) from public, anon;
revoke all on function public.review_dealer(uuid, boolean) from public, anon;
revoke all on function public.approve_payment(uuid) from public, anon;
revoke all on function public.reject_payment(uuid, text) from public, anon;
revoke all on function public.increment_views(uuid, uuid) from public, anon, authenticated;

grant execute on function public.set_initial_role(public.user_role) to authenticated;
grant execute on function public.create_dealer_profile(text, text, text) to authenticated;
grant execute on function public.publish_listing(uuid) to authenticated;
grant execute on function public.mark_listing_rented(uuid) to authenticated;
grant execute on function public.boost_listing(uuid) to authenticated;
grant execute on function public.book_visit(uuid, uuid, text) to authenticated;
grant execute on function public.respond_to_visit(uuid, public.visit_status) to authenticated;
grant execute on function public.review_dealer(uuid, boolean) to authenticated;
grant execute on function public.approve_payment(uuid) to authenticated;
grant execute on function public.reject_payment(uuid, text) to authenticated;
grant execute on function public.increment_views(uuid, uuid) to service_role;
