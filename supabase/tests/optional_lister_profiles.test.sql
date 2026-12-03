begin;

create extension if not exists pgtap with schema extensions;
select extensions.plan(21);

insert into auth.users (id, email, aud, role, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data)
values
  ('10000000-0000-0000-0000-000000000001', 'lister-a@example.test', 'authenticated', 'authenticated', '', now(), '{"provider":"email","providers":["email"]}', '{}'),
  ('10000000-0000-0000-0000-000000000002', 'lister-b@example.test', 'authenticated', 'authenticated', '', now(), '{"provider":"email","providers":["email"]}', '{}'),
  ('10000000-0000-0000-0000-000000000003', 'agency-owner@example.test', 'authenticated', 'authenticated', '', now(), '{"provider":"email","providers":["email"]}', '{}'),
  ('10000000-0000-0000-0000-000000000004', 'agency-agent-a@example.test', 'authenticated', 'authenticated', '', now(), '{"provider":"email","providers":["email"]}', '{}'),
  ('10000000-0000-0000-0000-000000000005', 'agency-agent-b@example.test', 'authenticated', 'authenticated', '', now(), '{"provider":"email","providers":["email"]}', '{}'),
  ('10000000-0000-0000-0000-000000000006', 'agency-agent-c@example.test', 'authenticated', 'authenticated', '', now(), '{"provider":"email","providers":["email"]}', '{}'),
  ('10000000-0000-0000-0000-000000000007', 'agency-agent-d@example.test', 'authenticated', 'authenticated', '', now(), '{"provider":"email","providers":["email"]}', '{}'),
  ('10000000-0000-0000-0000-000000000008', 'agency-agent-e@example.test', 'authenticated', 'authenticated', '', now(), '{"provider":"email","providers":["email"]}', '{}');

update public.profiles
set full_name = case id
  when '10000000-0000-0000-0000-000000000001' then 'Lister A'
  when '10000000-0000-0000-0000-000000000002' then 'Lister B'
  when '10000000-0000-0000-0000-000000000003' then 'Agency Owner'
  else 'Agency Agent'
end
where id between '10000000-0000-0000-0000-000000000001' and '10000000-0000-0000-0000-000000000008';

insert into public.dealers (profile_id, business_name, kind, status, cnic_verified)
values
  ('10000000-0000-0000-0000-000000000001', 'Lister A Homes', 'dealer', 'approved', true),
  ('10000000-0000-0000-0000-000000000002', 'Lister B Homes', 'owner', 'approved', true),
  ('10000000-0000-0000-0000-000000000003', 'Pending Agency', 'agency', 'pending', false);

insert into public.subscriptions (dealer_id, package_code, status, period_start, period_end)
values
  ('10000000-0000-0000-0000-000000000001', 'starter', 'active', now(), now() + interval '1 month'),
  ('10000000-0000-0000-0000-000000000002', 'starter', 'active', now(), now() + interval '1 month'),
  ('10000000-0000-0000-0000-000000000003', 'agency', 'active', now(), now() + interval '1 month');

insert into public.dealer_usage (dealer_id, period_start)
values
  ('10000000-0000-0000-0000-000000000001', now()),
  ('10000000-0000-0000-0000-000000000002', now()),
  ('10000000-0000-0000-0000-000000000003', now());

insert into public.dealer_members (dealer_id, profile_id, role)
values ('10000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000003', 'owner');

insert into public.listings (id, dealer_id, title, type, area_id, rent, status, published_at)
select '20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000002',
       'Approved rental home', 'house', a.id, 40000, 'active', now()
from public.areas as a where a.slug = 'bosan-road';

insert into public.visit_slots (id, dealer_id, starts_at, ends_at)
values
  ('30000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000002', now() + interval '2 days', now() + interval '2 days 30 minutes'),
  ('30000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000002', now() + interval '3 days', now() + interval '3 days 30 minutes');

insert into public.payments (id, dealer_id, kind, package_code, quantity, period_months, amount, method, receipt_path)
values ('40000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000002',
        'package', 'standard', 1, 1, 2500, 'bank_transfer', '10000000-0000-0000-0000-000000000002/receipt.pdf');

set local role authenticated;
select set_config('request.jwt.claim.role', 'authenticated', true);
select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000001', true);
select extensions.lives_ok(
  $$select public.book_visit('30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', null)$$,
  'a lister account with no legacy role can book a visit on someone else’s listing'
);
select extensions.is(
  (select count(*) from public.visit_slots where id = '30000000-0000-0000-0000-000000000001'),
  1::bigint,
  'a lister who booked the viewing can still read its time after the slot is taken'
);

select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000002', true);
select extensions.throws_ok(
  $$select public.book_visit('30000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000001', null)$$,
  '42501',
  'You cannot book a visit for a listing you manage.',
  'a lister cannot book a visit on a listing they manage'
);

select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000001', true);
select extensions.throws_ok(
  $$select public.approve_payment('40000000-0000-0000-0000-000000000001')$$,
  '42501',
  'Only an admin can approve payments.',
  'a non-admin lister cannot approve payments'
);
select extensions.throws_ok(
  $$update public.profiles set is_admin = true where id = '10000000-0000-0000-0000-000000000001'$$,
  '42501',
  'Only an admin can change the administrator flag.',
  'a non-admin cannot promote an account to administrator'
);

select extensions.lives_ok(
  $$insert into public.saved_listings (tenant_id, listing_id)
    values ('10000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001')$$,
  'a lister account can save another lister’s home'
);
select extensions.lives_ok(
  $$insert into public.enquiries (listing_id, dealer_id, tenant_id, kind)
    values ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001', 'call')$$,
  'a lister account can enquire about another lister’s home'
);
select extensions.lives_ok(
  $$insert into public.reports (listing_id, reporter_id, reason)
    values ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'other')$$,
  'a lister account can report another lister’s home'
);

select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000002', true);
select extensions.throws_ok(
  $$insert into public.enquiries (listing_id, dealer_id, tenant_id, kind)
    values ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000002', 'call')$$,
  '42501',
  'new row violates row-level security policy for table "enquiries"',
  'a lister cannot enquire about their own listing'
);
select extensions.throws_ok(
  $$insert into public.reports (listing_id, reporter_id, reason)
    values ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000002', 'other')$$,
  '42501',
  'new row violates row-level security policy for table "reports"',
  'a lister cannot report their own listing'
);

select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000003', true);
select extensions.lives_ok(
  $$insert into public.dealer_members (dealer_id, profile_id, role)
    values ('10000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000004', 'agent')$$,
  'an agency owner can add an agent'
);

select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000004', true);
select extensions.throws_ok(
  $$insert into public.dealer_members (dealer_id, profile_id, role)
    values ('10000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000005', 'agent')$$,
  '42501',
  'new row violates row-level security policy for table "dealer_members"',
  'an agency agent cannot add team members'
);
update public.dealers set status = 'approved' where profile_id = '10000000-0000-0000-0000-000000000003';
select extensions.is(
  (select status from public.dealers where profile_id = '10000000-0000-0000-0000-000000000003'),
  'pending',
  'an agency agent cannot change the agency review status'
);

select extensions.lives_ok(
  $$insert into public.listings (id, dealer_id, title, type, area_id, rent, status)
    select '20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000003',
           'Agency draft home', 'house', a.id, 50000, 'draft'
    from public.areas as a where a.slug = 'bosan-road'$$,
  'an agency agent can create a private draft for their agency'
);
select extensions.throws_ok(
  $$select public.publish_listing('20000000-0000-0000-0000-000000000002')$$,
  '42501',
  'The lister profile must be approved before publishing.',
  'an agency agent cannot publish a listing before profile approval'
);

select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000003', true);
select extensions.lives_ok(
  $$insert into public.dealer_members (dealer_id, profile_id, role)
    values
      ('10000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000005', 'agent'),
      ('10000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000006', 'agent'),
      ('10000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000007', 'agent')$$,
  'an agency owner can add members up to the active package seat limit'
);
select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000004', true);
delete from public.dealer_members
where dealer_id = '10000000-0000-0000-0000-000000000003'
  and profile_id = '10000000-0000-0000-0000-000000000005';
select extensions.is(
  (select count(*) from public.dealer_members where dealer_id = '10000000-0000-0000-0000-000000000003' and profile_id = '10000000-0000-0000-0000-000000000005'),
  1::bigint,
  'an agency agent cannot remove another team member'
);
select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000003', true);
select extensions.throws_ok(
  $$insert into public.dealer_members (dealer_id, profile_id, role)
    values ('10000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000008', 'agent')$$,
  '23514',
  'The active package allows up to 5 agency members.',
  'an agency owner cannot exceed the active package seat limit'
);
select extensions.is(
  (select count(*) from public.dealer_members where dealer_id = '10000000-0000-0000-0000-000000000003'),
  5::bigint,
  'the agency owner seat is included in the package limit'
);
select extensions.lives_ok(
  $$delete from public.dealer_members
    where dealer_id = '10000000-0000-0000-0000-000000000003'
      and profile_id = '10000000-0000-0000-0000-000000000007'$$,
  'an agency owner can remove a team member'
);
delete from public.dealer_members
where dealer_id = '10000000-0000-0000-0000-000000000003'
  and profile_id = '10000000-0000-0000-0000-000000000003';
select extensions.is(
  (select count(*) from public.dealer_members where dealer_id = '10000000-0000-0000-0000-000000000003' and role = 'owner'),
  1::bigint,
  'the agency owner membership cannot be removed'
);

reset role;
select * from extensions.finish();
rollback;
