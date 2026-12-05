begin;

create extension if not exists pgtap with schema extensions;
select extensions.plan(15);

insert into auth.users (id, email, aud, role, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data)
values
  ('51000000-0000-0000-0000-000000000001', 'security-owner@example.test', 'authenticated', 'authenticated', '', now(), '{"provider":"email","providers":["email"]}', '{}'),
  ('51000000-0000-0000-0000-000000000002', 'security-renter-a@example.test', 'authenticated', 'authenticated', '', now(), '{"provider":"email","providers":["email"]}', '{}'),
  ('51000000-0000-0000-0000-000000000003', 'security-renter-b@example.test', 'authenticated', 'authenticated', '', now(), '{"provider":"email","providers":["email"]}', '{}');

insert into public.dealers (profile_id, business_name, kind, status, cnic_verified)
values ('51000000-0000-0000-0000-000000000001', 'Security Test Homes', 'dealer', 'approved', true);
update public.profiles
set full_name = 'Security Test Dealer', phone = '+92 300 1234567'
where id = '51000000-0000-0000-0000-000000000001';
update public.dealers
set about = 'A property dealer serving rental homes across Multan.'
where profile_id = '51000000-0000-0000-0000-000000000001';

insert into public.subscriptions (dealer_id, package_code, status, period_start, period_end)
values ('51000000-0000-0000-0000-000000000001', 'starter', 'active', date_trunc('second', now()), now() + interval '1 month');
insert into public.dealer_usage (dealer_id, period_start, listings_used)
values ('51000000-0000-0000-0000-000000000001', date_trunc('second', now()), 9);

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
       'Tenth Starter listing', 'house', a.id, 50000, 'draft'
from public.areas as a where a.slug = 'bosan-road';
insert into public.listings (id, dealer_id, title, type, area_id, rent, status)
select '52000000-0000-0000-0000-000000000004', '51000000-0000-0000-0000-000000000001',
       'Eleventh Starter listing', 'house', a.id, 52000, 'draft'
from public.areas as a where a.slug = 'bosan-road';
insert into public.listings (id, dealer_id, title, type, area_id, rent, status, published_at)
select fixture.id, '51000000-0000-0000-0000-000000000001', fixture.title,
       'house', a.id, 44000, 'active', now()
from (values
  ('52000000-0000-0000-0000-000000000005'::uuid, 'Existing active listing two'),
  ('52000000-0000-0000-0000-000000000006'::uuid, 'Existing active listing three'),
  ('52000000-0000-0000-0000-000000000007'::uuid, 'Existing active listing four'),
  ('52000000-0000-0000-0000-000000000008'::uuid, 'Existing active listing five'),
  ('52000000-0000-0000-0000-000000000009'::uuid, 'Existing active listing six'),
  ('52000000-0000-0000-0000-000000000010'::uuid, 'Existing active listing seven'),
  ('52000000-0000-0000-0000-000000000011'::uuid, 'Existing active listing eight'),
  ('52000000-0000-0000-0000-000000000012'::uuid, 'Existing active listing nine')
) as fixture(id, title)
cross join public.areas as a
where a.slug = 'bosan-road';

insert into public.listing_private_details (listing_id, address_line, lat, lng)
values ('52000000-0000-0000-0000-000000000002', '42 Private Street', 30.198, 71.468);
insert into public.listing_photos (id, listing_id, path, sort)
values
  ('53000000-0000-0000-0000-000000000001', '52000000-0000-0000-0000-000000000002', '51000000-0000-0000-0000-000000000001/52000000-0000-0000-0000-000000000002/photo-1.webp', 0),
  ('53000000-0000-0000-0000-000000000002', '52000000-0000-0000-0000-000000000003', '51000000-0000-0000-0000-000000000001/52000000-0000-0000-0000-000000000003/photo-1.webp', 0),
  ('53000000-0000-0000-0000-000000000003', '52000000-0000-0000-0000-000000000003', '51000000-0000-0000-0000-000000000003/photo-2.webp', 1),
  ('53000000-0000-0000-0000-000000000004', '52000000-0000-0000-0000-000000000003', '51000000-0000-0000-0000-000000000004/photo-3.webp', 2),
  ('53000000-0000-0000-0000-000000000005', '52000000-0000-0000-0000-000000000003', '51000000-0000-0000-0000-000000000005/photo-4.webp', 3),
  ('53000000-0000-0000-0000-000000000006', '52000000-0000-0000-0000-000000000004', '51000000-0000-0000-0000-000000000006/photo-1.webp', 0),
  ('53000000-0000-0000-0000-000000000007', '52000000-0000-0000-0000-000000000004', '51000000-0000-0000-0000-000000000007/photo-2.webp', 1),
  ('53000000-0000-0000-0000-000000000008', '52000000-0000-0000-0000-000000000004', '51000000-0000-0000-0000-000000000008/photo-3.webp', 2),
  ('53000000-0000-0000-0000-000000000009', '52000000-0000-0000-0000-000000000004', '51000000-0000-0000-0000-000000000009/photo-4.webp', 3);
insert into public.listing_photo_capture_metadata (photo_id, lat, lng, captured_at)
values ('53000000-0000-0000-0000-000000000001', 30.198, 71.468, now());

insert into public.visit_slots (id, dealer_id, starts_at, ends_at)
values ('54000000-0000-0000-0000-000000000001', '51000000-0000-0000-0000-000000000001', now() + interval '2 days', now() + interval '2 days 30 minutes');

insert into storage.objects (bucket_id, name)
values
  ('receipts', '51000000-0000-0000-0000-000000000001/payment-receipt.pdf'),
  ('verification-docs', '51000000-0000-0000-0000-000000000001/cnic-front.png'),
  ('verification-docs', '51000000-0000-0000-0000-000000000001/cnic-back.png'),
  ('verification-docs', '51000000-0000-0000-0000-000000000001/cnic-portrait.png');
insert into public.lister_verification_documents (
  dealer_id, storage_path, back_storage_path, portrait_storage_path
)
values (
  '51000000-0000-0000-0000-000000000001',
  '51000000-0000-0000-0000-000000000001/cnic-front.png',
  '51000000-0000-0000-0000-000000000001/cnic-back.png',
  '51000000-0000-0000-0000-000000000001/cnic-portrait.png'
);
insert into public.cnic_verifications (
  profile_id, cnic_number, cnic_fingerprint, full_name, father_name,
  date_of_birth, gender, current_address, permanent_address,
  front_storage_path, back_storage_path, portrait_storage_path, verified_at
)
values (
  '51000000-0000-0000-0000-000000000001', '51000-0000001-1', repeat('5', 64),
  'Security Test Dealer', 'Security Test Father', '01-01-1980', 'Male',
  'Current Test Road, Multan', 'Permanent Test Road, Multan',
  '51000000-0000-0000-0000-000000000001/cnic-front.png',
  '51000000-0000-0000-0000-000000000001/cnic-back.png',
  '51000000-0000-0000-0000-000000000001/cnic-portrait.png', now()
);

set local role anon;
select set_config('request.jwt.claim.role', 'anon', true);
select set_config('request.jwt.claim.sub', '', true);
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
  (select count(*) from public.listings where id = '52000000-0000-0000-0000-000000000001'),
  0::bigint,
  'a signed-in renter cannot read a draft listing'
);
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
select extensions.is(
  (select listings_limit from public.packages where code = 'starter'),
  10,
  'the free Starter package allows ten active listings'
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
select extensions.lives_ok(
  $$select public.publish_listing('52000000-0000-0000-0000-000000000003')$$,
  'a dealer can publish the tenth listing on the free plan'
);
select extensions.is(
  (select count(*) from public.listings
    where dealer_id = '51000000-0000-0000-0000-000000000001' and status = 'active'),
  10::bigint,
  'the account now has exactly ten active listings'
);
select extensions.is(
  (select listings_used from public.dealer_usage where dealer_id = '51000000-0000-0000-0000-000000000001'),
  10,
  'publishing the tenth listing uses the tenth Starter slot'
);
select extensions.throws_ok(
  $$select public.publish_listing('52000000-0000-0000-0000-000000000004')$$,
  '23514',
  'The active package has no listing slots left.',
  'a dealer cannot publish an eleventh listing on the free plan'
);

reset role;
select * from extensions.finish();
rollback;
