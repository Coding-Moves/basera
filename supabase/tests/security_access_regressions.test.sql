begin;

create extension if not exists pgtap with schema extensions;
select extensions.plan(11);

insert into auth.users (id, email, aud, role, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data)
values
  ('51000000-0000-0000-0000-000000000001', 'security-owner@example.test', 'authenticated', 'authenticated', '', now(), '{"provider":"email","providers":["email"]}', '{}'),
  ('51000000-0000-0000-0000-000000000002', 'security-renter-a@example.test', 'authenticated', 'authenticated', '', now(), '{"provider":"email","providers":["email"]}', '{}'),
  ('51000000-0000-0000-0000-000000000003', 'security-renter-b@example.test', 'authenticated', 'authenticated', '', now(), '{"provider":"email","providers":["email"]}', '{}');

insert into public.dealers (profile_id, business_name, kind, status)
values ('51000000-0000-0000-0000-000000000001', 'Security Test Homes', 'owner', 'approved');

insert into public.subscriptions (dealer_id, package_code, status, period_start, period_end)
values ('51000000-0000-0000-0000-000000000001', 'starter', 'active', date_trunc('second', now()), now() + interval '1 month');
insert into public.dealer_usage (dealer_id, period_start, listings_used)
values ('51000000-0000-0000-0000-000000000001', date_trunc('second', now()), 1);

insert into public.listings (id, dealer_id, title, type, area_id, rent, status, published_at)
select '52000000-0000-0000-0000-000000000001', '51000000-0000-0000-0000-000000000001',
       'Private draft rental home', 'house', a.id, 42000, 'draft', null
from public.areas as a where a.slug = 'bosan-road';
insert into public.listings (id, dealer_id, title, type, area_id, rent, status, published_at)
select '52000000-0000-0000-0000-000000000002', '51000000-0000-0000-0000-000000000001',
       'Published rental home', 'house', a.id, 45000, 'active', now()
from public.areas as a where a.slug = 'bosan-road';
insert into public.listings (id, dealer_id, title, type, area_id, rent, status)
select '52000000-0000-0000-0000-000000000003', '51000000-0000-0000-0000-000000000001',
       'Second listing over package limit', 'house', a.id, 50000, 'draft'
from public.areas as a where a.slug = 'bosan-road';

insert into public.listing_private_details (listing_id, address_line, lat, lng)
values ('52000000-0000-0000-0000-000000000002', '42 Private Street', 30.198, 71.468);
insert into public.listing_photos (id, listing_id, path, sort)
values
  ('53000000-0000-0000-0000-000000000001', '52000000-0000-0000-0000-000000000002', '51000000-0000-0000-0000-000000000001/52000000-0000-0000-0000-000000000002/photo-1.webp', 0),
  ('53000000-0000-0000-0000-000000000002', '52000000-0000-0000-0000-000000000003', '51000000-0000-0000-0000-000000000001/52000000-0000-0000-0000-000000000003/photo-1.webp', 0),
  ('53000000-0000-0000-0000-000000000003', '52000000-0000-0000-0000-000000000003', '51000000-0000-0000-0000-000000000003/photo-2.webp', 1),
  ('53000000-0000-0000-0000-000000000004', '52000000-0000-0000-0000-000000000003', '51000000-0000-0000-0000-000000000004/photo-3.webp', 2),
  ('53000000-0000-0000-0000-000000000005', '52000000-0000-0000-0000-000000000003', '51000000-0000-0000-0000-000000000005/photo-4.webp', 3);
insert into public.listing_photo_capture_metadata (photo_id, lat, lng, captured_at)
values ('53000000-0000-0000-0000-000000000001', 30.198, 71.468, now());

insert into public.visit_slots (id, dealer_id, starts_at, ends_at)
values ('54000000-0000-0000-0000-000000000001', '51000000-0000-0000-0000-000000000001', now() + interval '2 days', now() + interval '2 days 30 minutes');

insert into public.storage.objects (bucket_id, name)
values
  ('receipts', '51000000-0000-0000-0000-000000000001/payment-receipt.pdf'),
  ('verification-docs', '51000000-0000-0000-0000-000000000001/cnic-front.png');

set local role anon;
select set_config('request.jwt.claim.role', 'anon', true);
select set_config('request.jwt.claim.sub', '', true);
select extensions.is(
  (select count(*) from public.listings where id = '52000000-0000-0000-0000-000000000001'),
  0::bigint,
  'anonymous visitors cannot read draft listings'
);
select extensions.is(
  (select count(*) from public.listings where id = '52000000-0000-0000-0000-000000000002'),
  1::bigint,
  'anonymous visitors can still read published listings'
);
select extensions.is(
  (select count(*) from storage.objects where bucket_id = 'receipts' and name = '51000000-0000-0000-0000-000000000001/payment-receipt.pdf'),
  0::bigint,
  'anonymous visitors cannot read payment receipt objects'
);
select extensions.is(
  (select count(*) from storage.objects where bucket_id = 'verification-docs' and name = '51000000-0000-0000-0000-000000000001/cnic-front.png'),
  0::bigint,
  'anonymous visitors cannot read private CNIC objects'
);

reset role;
set local role authenticated;
select set_config('request.jwt.claim.role', 'authenticated', true);
select set_config('request.jwt.claim.sub', '51000000-0000-0000-0000-000000000002', true);
select extensions.is(
  (select count(*) from public.listing_private_details where listing_id = '52000000-0000-0000-0000-000000000002'),
  0::bigint,
  'renters cannot read a listing exact address or coordinates'
);
select extensions.is(
  (select count(*) from public.listing_photo_capture_metadata where photo_id = '53000000-0000-0000-0000-000000000001'),
  0::bigint,
  'renters cannot read private photo GPS metadata'
);
select extensions.lives_ok(
  $$select public.book_visit('54000000-0000-0000-0000-000000000001', '52000000-0000-0000-0000-000000000002', null)$$,
  'the first renter can book an available viewing slot'
);
select extensions.is(
  (select is_booked from public.visit_slots where id = '54000000-0000-0000-0000-000000000001'),
  true,
  'booking marks the viewing slot as taken'
);
select extensions.is(
  (select count(*) from public.visits where slot_id = '54000000-0000-0000-0000-000000000001'),
  1::bigint,
  'only one visit exists for the viewing slot'
);

select set_config('request.jwt.claim.sub', '51000000-0000-0000-0000-000000000003', true);
select extensions.throws_ok(
  $$select public.book_visit('54000000-0000-0000-0000-000000000001', '52000000-0000-0000-0000-000000000002', null)$$,
  '23505',
  'That visit slot is no longer available.',
  'a second renter cannot double-book the same viewing slot'
);

select set_config('request.jwt.claim.sub', '51000000-0000-0000-0000-000000000001', true);
select extensions.throws_ok(
  $$select public.publish_listing('52000000-0000-0000-0000-000000000003')$$,
  '23514',
  'The active package has no listing slots left.',
  'an owner cannot publish beyond the active package listing limit'
);

reset role;
select * from extensions.finish();
rollback;
