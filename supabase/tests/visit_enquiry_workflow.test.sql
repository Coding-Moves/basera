begin;

create extension if not exists pgtap with schema extensions;
select extensions.plan(6);

insert into auth.users (id, email, aud, role, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data)
values
  ('61000000-0000-0000-0000-000000000001', 'workflow-owner@example.test', 'authenticated', 'authenticated', '', now(), '{"provider":"email","providers":["email"]}', '{}'),
  ('61000000-0000-0000-0000-000000000002', 'workflow-renter@example.test', 'authenticated', 'authenticated', '', now(), '{"provider":"email","providers":["email"]}', '{}');

insert into public.dealers (profile_id, business_name, kind, status)
values ('61000000-0000-0000-0000-000000000001', 'Workflow Homes', 'owner', 'approved');

insert into public.subscriptions (dealer_id, package_code, status, period_start, period_end)
values ('61000000-0000-0000-0000-000000000001', 'starter', 'active', now(), now() + interval '1 month');
insert into public.dealer_usage (dealer_id, period_start)
values ('61000000-0000-0000-0000-000000000001', now());

insert into public.listings (id, dealer_id, title, type, area_id, rent, status, published_at)
select '62000000-0000-0000-0000-000000000001', '61000000-0000-0000-0000-000000000001',
       'Viewing workflow home', 'house', a.id, 40000, 'active', now()
from public.areas as a where a.slug = 'bosan-road';

insert into public.visit_slots (id, dealer_id, starts_at, ends_at, is_booked)
values
  ('63000000-0000-0000-0000-000000000001', '61000000-0000-0000-0000-000000000001', now() + interval '2 days', now() + interval '2 days 30 minutes', false),
  ('63000000-0000-0000-0000-000000000002', '61000000-0000-0000-0000-000000000001', now() + interval '3 days', now() + interval '3 days 30 minutes', true);
insert into public.visits (id, listing_id, tenant_id, dealer_id, slot_id, status)
values ('64000000-0000-0000-0000-000000000001', '62000000-0000-0000-0000-000000000001', '61000000-0000-0000-0000-000000000002', '61000000-0000-0000-0000-000000000001', '63000000-0000-0000-0000-000000000002', 'confirmed');

insert into public.enquiries (id, listing_id, dealer_id, tenant_id, kind)
values
  ('65000000-0000-0000-0000-000000000001', '62000000-0000-0000-0000-000000000001', '61000000-0000-0000-0000-000000000001', '61000000-0000-0000-0000-000000000002', 'whatsapp'),
  ('65000000-0000-0000-0000-000000000002', '62000000-0000-0000-0000-000000000001', '61000000-0000-0000-0000-000000000001', '61000000-0000-0000-0000-000000000002', 'visit');

set local role anon;
select set_config('request.jwt.claim.role', 'anon', true);
select set_config('request.jwt.claim.sub', '', true);
select extensions.is(
  (select count(*) from public.visit_slots where id in ('63000000-0000-0000-0000-000000000001', '63000000-0000-0000-0000-000000000002')),
  2::bigint,
  'public visitors can see open and taken future times without reading visit records'
);
select extensions.is(
  (select count(*) from public.visits where id = '64000000-0000-0000-0000-000000000001'),
  0::bigint,
  'anonymous visitors cannot read private visit details'
);

reset role;
set local role authenticated;
select set_config('request.jwt.claim.role', 'authenticated', true);
select set_config('request.jwt.claim.sub', '61000000-0000-0000-0000-000000000001', true);
select extensions.lives_ok(
  $$select public.mark_enquiry_handled('65000000-0000-0000-0000-000000000001')$$,
  'a lister can mark their own call or WhatsApp enquiry handled'
);
select extensions.is(
  (select state from public.enquiries where id = '65000000-0000-0000-0000-000000000001'),
  'handled',
  'handling a contact request updates its unread state'
);
select extensions.throws_ok(
  $$select public.mark_enquiry_handled('65000000-0000-0000-0000-000000000002')$$,
  '22023',
  'Visit requests are handled with the visit response buttons.',
  'visit requests cannot bypass confirm or decline'
);

reset role;
set local role authenticated;
select set_config('request.jwt.claim.role', 'authenticated', true);
select set_config('request.jwt.claim.sub', '61000000-0000-0000-0000-000000000002', true);
select extensions.throws_ok(
  $$select public.mark_enquiry_handled('65000000-0000-0000-0000-000000000001')$$,
  '42501',
  'That request is not available to your lister team.',
  'a renter cannot mark another lister’s enquiry handled'
);

reset role;
select * from extensions.finish();
rollback;
