begin;

create extension if not exists pgtap with schema extensions;
select extensions.plan(36);

insert into auth.users (id, email, aud, role, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data)
values
  ('90000000-0000-0000-0000-000000000001', 'legacy-lister@example.test', 'authenticated', 'authenticated', '', now(), '{"provider":"email","providers":["email"]}', '{}'),
  ('90000000-0000-0000-0000-000000000002', 'new-homeowner@example.test', 'authenticated', 'authenticated', '', now(), '{"provider":"email","providers":["email"]}', '{}'),
  ('90000000-0000-0000-0000-000000000003', 'other-user@example.test', 'authenticated', 'authenticated', '', now(), '{"provider":"email","providers":["email"]}', '{}'),
  ('90000000-0000-0000-0000-000000000004', 'review-admin@example.test', 'authenticated', 'authenticated', '', now(), '{"provider":"email","providers":["email"]}', '{}'),
  ('90000000-0000-0000-0000-000000000005', 'new-dealer@example.test', 'authenticated', 'authenticated', '', now(), '{"provider":"email","providers":["email"]}', '{}');

update public.profiles set is_admin = true where id = '90000000-0000-0000-0000-000000000004';
update public.profiles set full_name = 'Legacy Lister' where id = '90000000-0000-0000-0000-000000000001';
update public.profiles set full_name = 'New Homeowner' where id = '90000000-0000-0000-0000-000000000002';
update public.profiles set full_name = 'Other User' where id = '90000000-0000-0000-0000-000000000003';
update public.profiles set full_name = 'New Property Dealer' where id = '90000000-0000-0000-0000-000000000005';
insert into public.dealers (profile_id, business_name, kind)
values ('90000000-0000-0000-0000-000000000001', 'Legacy Lister Homes', 'owner');
insert into public.listings (id, dealer_id, title, type, area_id, rent, status)
select '90000000-0000-0000-0000-000000000010', '90000000-0000-0000-0000-000000000001',
       'Legacy draft home', 'house', a.id, 45000, 'draft'
from public.areas as a where a.slug = 'bosan-road';

select extensions.throws_ok(
  $$update public.listings set status = 'active' where id = '90000000-0000-0000-0000-000000000010'$$,
  '23514',
  'Complete your property profile and pass both CNIC document checks before publishing.',
  'an existing lister cannot publish a home with an incomplete profile'
);

insert into storage.objects (bucket_id, name)
values
  ('verification-docs', '90000000-0000-0000-0000-000000000001/old-front.png'),
  ('verification-docs', '90000000-0000-0000-0000-000000000001/replacement-front.png'),
  ('verification-docs', '90000000-0000-0000-0000-000000000001/replacement-back.png'),
  ('verification-docs', '90000000-0000-0000-0000-000000000001/replacement-portrait.jpg'),
  ('verification-docs', '90000000-0000-0000-0000-000000000002/new-front.png'),
  ('verification-docs', '90000000-0000-0000-0000-000000000002/new-back.png'),
  ('verification-docs', '90000000-0000-0000-0000-000000000002/new-portrait.jpg'),
  ('verification-docs', '90000000-0000-0000-0000-000000000003/unverified-front.png'),
  ('verification-docs', '90000000-0000-0000-0000-000000000005/dealer-front.png');

insert into storage.objects (bucket_id, name)
values
  ('verification-docs', '90000000-0000-0000-0000-000000000005/dealer-back.png'),
  ('verification-docs', '90000000-0000-0000-0000-000000000005/dealer-portrait.jpg');

insert into public.cnic_verifications (
  profile_id, cnic_number, cnic_fingerprint, full_name, father_name,
  date_of_birth, gender, current_address, permanent_address,
  front_storage_path, back_storage_path, portrait_storage_path, verified_at
) values
  (
    '90000000-0000-0000-0000-000000000002', '12345-1234567-1', repeat('1', 64),
    'New Homeowner', 'Homeowner Father', '01-01-1990', 'Female',
    'Current Road, Multan', 'Permanent Road, Multan',
    '90000000-0000-0000-0000-000000000002/new-front.png',
    '90000000-0000-0000-0000-000000000002/new-back.png',
    '90000000-0000-0000-0000-000000000002/new-portrait.jpg', now()
  ),
  (
    '90000000-0000-0000-0000-000000000005', '23456-2345678-2', repeat('2', 64),
    'New Property Dealer', 'Dealer Father', '02-02-1980', 'Male',
    'Dealer Current Road, Multan', 'Dealer Permanent Road, Multan',
    '90000000-0000-0000-0000-000000000005/dealer-front.png',
    '90000000-0000-0000-0000-000000000005/dealer-back.png',
    '90000000-0000-0000-0000-000000000005/dealer-portrait.jpg', now()
  );

set local role authenticated;
select set_config('request.jwt.claim.role', 'authenticated', true);
select set_config('request.jwt.claim.sub', '90000000-0000-0000-0000-000000000002', true);
select extensions.throws_ok(
  $$select public.create_dealer_profile('New Homeowner', 'owner', '+923001234567', '90000000-0000-0000-0000-000000000002/new-front.png', 'Too short')$$,
  '22023',
  'Add an introduction using 20 to 2,000 characters.',
  'a new lister must complete the public profile introduction'
);
select extensions.throws_ok(
  $$select public.create_dealer_profile('New Homeowner', 'owner', '+923001234567', null, 'A local homeowner renting in Multan')$$,
  '22023',
  'Upload your own CNIC photo before submitting the profile.',
  'a lister profile cannot be created without a CNIC image'
);
select extensions.throws_ok(
  $$select public.create_dealer_profile('New Homeowner', 'owner', '03001234567', '90000000-0000-0000-0000-000000000002/new-front.png', 'A local homeowner renting in Multan')$$,
  '22023',
  'Enter a valid international contact phone number.',
  'lister onboarding rejects local phone formatting instead of silently accepting it'
);
select extensions.lives_ok(
  $$select public.create_dealer_profile('New Homeowner', 'owner', '+923001234567', '90000000-0000-0000-0000-000000000002/new-front.png', 'A local homeowner renting in Multan')$$,
  'a signed-in homeowner can create a profile with their private CNIC image'
);
select extensions.is((select status from public.dealers where profile_id = '90000000-0000-0000-0000-000000000002'), 'approved', 'new homeowners can publish without staff review');
select extensions.is((select phone from public.profiles where id = '90000000-0000-0000-0000-000000000002'), '+923001234567', 'the contact phone is saved with the profile');
select extensions.is((select package_code from public.subscriptions where dealer_id = '90000000-0000-0000-0000-000000000002'), 'starter', 'a new lister receives the Starter package');
select extensions.is((select count(*) from public.lister_verification_documents where dealer_id = '90000000-0000-0000-0000-000000000002'), 1::bigint, 'the homeowner CNIC image is attached to the private verification record');
select extensions.ok(
  exists (
    select 1 from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and policyname = 'verification_docs_delete_own_unreferenced_folder'
      and qual like '%cnic_verifications%'
      and qual like '%back_storage_path%'
      and qual like '%portrait_storage_path%'
  ),
  'the storage delete policy protects saved CNIC sides and portraits'
);
select extensions.throws_ok(
  $$select public.create_dealer_profile('Spoofed Homeowner', 'owner', '+923007654321', '90000000-0000-0000-0000-000000000001/old-front.png', 'A local homeowner renting in Multan')$$,
  '22023',
  'Upload your own CNIC photo before submitting the profile.',
  'a user cannot attach another account’s uploaded file'
);
select extensions.throws_ok(
  $$select public.create_dealer_profile('New Agency', 'agency', '+923001234567', '90000000-0000-0000-0000-000000000002/new-front.png', 'A local rental team')$$,
  '22023',
  'Choose homeowner or property dealer.',
  'new profile setup offers the simple account, homeowner, and property dealer types'
);

select set_config('request.jwt.claim.sub', '90000000-0000-0000-0000-000000000005', true);
select extensions.lives_ok(
  $$select public.create_dealer_profile('Town Rentals', 'dealer', '+923005551212', '90000000-0000-0000-0000-000000000005/dealer-front.png', 'A rental business serving Multan')$$,
  'a property dealer can create a business profile with their own CNIC image'
);
select extensions.is((select kind from public.dealers where profile_id = '90000000-0000-0000-0000-000000000005'), 'dealer', 'the profile is stored as a property dealer');

select set_config('request.jwt.claim.sub', '90000000-0000-0000-0000-000000000003', true);
select extensions.throws_ok(
  $$select public.create_dealer_profile('Unverified Homeowner', 'owner', '+923001112222', '90000000-0000-0000-0000-000000000003/unverified-front.png', 'A local homeowner renting in Multan')$$,
  '22023',
  'Complete both CNIC document checks before submitting the profile.',
  'a user cannot create a lister profile using an unverified CNIC upload'
);
select extensions.is((select count(*) from public.lister_verification_documents), 0::bigint, 'another user cannot read private document metadata');
select extensions.is(
  (
    select count(*) from storage.objects
    where bucket_id = 'verification-docs'
      and (storage.foldername(name))[1] <> '90000000-0000-0000-0000-000000000003'
  ),
  0::bigint,
  'another user cannot read private CNIC objects'
);
select extensions.is((select count(*) from public.cnic_verifications), 0::bigint, 'another user cannot read private extracted CNIC details');
select extensions.throws_ok(
  $$select public.review_dealer('90000000-0000-0000-0000-000000000002', true)$$,
  '42501',
  'Only an admin can review lister profiles.',
  'a regular account cannot approve a lister'
);

select set_config('request.jwt.claim.sub', '90000000-0000-0000-0000-000000000004', true);
select extensions.throws_ok(
  $$select public.review_dealer('90000000-0000-0000-0000-000000000001', true)$$,
  '23514',
  'The lister must submit a private CNIC photo before approval.',
  'an admin cannot approve a pending profile without its private CNIC image'
);

select set_config('request.jwt.claim.sub', '90000000-0000-0000-0000-000000000001', true);
select extensions.lives_ok(
  $$select public.update_lister_verification('+923019876543', '90000000-0000-0000-0000-000000000001/old-front.png')$$,
  'a legacy pending lister can finish verification without recreating the profile'
);
select extensions.is((select phone from public.profiles where id = '90000000-0000-0000-0000-000000000001'), '+923019876543', 'the legacy profile phone is updated');
select extensions.throws_ok(
  $$select public.update_my_profile('Legacy Lister', '+923019876543', 'Legacy Lister Homes', 'Too short')$$,
  '22023',
  'Add at least 20 characters about your homes so renters know what to expect.',
  'a lister cannot leave required public profile information incomplete'
);
select extensions.lives_ok(
  $$select public.update_my_profile('Legacy Lister', '+923019876543', 'Legacy Lister Homes', 'A local property owner sharing a clear rental home listing.')$$,
  'an existing lister can complete their public profile details'
);
select extensions.lives_ok(
  $$select public.save_my_lister_verification_document('90000000-0000-0000-0000-000000000001/replacement-front.png')$$,
  'an existing lister can replace their own private CNIC image from profile settings'
);
select extensions.is((select storage_path from public.lister_verification_documents where dealer_id = '90000000-0000-0000-0000-000000000001'), '90000000-0000-0000-0000-000000000001/replacement-front.png', 'the replacement CNIC image becomes the active private document');

set local role service_role;
select set_config('request.jwt.claim.role', 'service_role', true);
select extensions.lives_ok(
  $$select public.complete_cnic_verification(
    '90000000-0000-0000-0000-000000000001', '34567-3456789-3', repeat('3', 64),
    'Legacy Lister', 'Legacy Father', '03-03-1975', 'Male',
    'Legacy Current Road, Multan', 'Legacy Permanent Road, Multan',
    '90000000-0000-0000-0000-000000000001/replacement-front.png',
    '90000000-0000-0000-0000-000000000001/replacement-back.png',
    '90000000-0000-0000-0000-000000000001/replacement-portrait.jpg'
  )$$,
  'the server verification workflow saves both sides and marks a legacy lister verified'
);
reset role;
set local role authenticated;
select set_config('request.jwt.claim.role', 'authenticated', true);
select set_config('request.jwt.claim.sub', '90000000-0000-0000-0000-000000000004', true);

select extensions.lives_ok(
  $$select public.review_dealer('90000000-0000-0000-0000-000000000001', true)$$,
  'an admin can approve a legacy lister after they complete their CNIC record'
);
set local role service_role;
select extensions.lives_ok(
  $$update public.listings set status = 'active', published_at = now() where id = '90000000-0000-0000-0000-000000000010'$$,
  'a complete, approved lister profile can publish a home'
);
reset role;
select extensions.lives_ok(
  $$select public.review_dealer('90000000-0000-0000-0000-000000000002', false)$$,
  'an admin can suspend a homeowner account'
);
select extensions.is((select status from public.dealers where profile_id = '90000000-0000-0000-0000-000000000002'), 'suspended', 'admin suspension still stops publishing');

reset role;
set local role anon;
select set_config('request.jwt.claim.role', 'anon', true);
select set_config('request.jwt.claim.sub', '', true);
select extensions.is((select count(*) from public.dealers where profile_id = '90000000-0000-0000-0000-000000000005'), 1::bigint, 'the public can find an approved dealer profile');
select extensions.is((select count(*) from public.dealers where profile_id = '90000000-0000-0000-0000-000000000002'), 0::bigint, 'a suspended lister profile is not public');
select extensions.is(has_column_privilege('anon', 'public.dealers', 'cnic_verified', 'select'), false, 'anonymous users cannot read CNIC verification state');
select extensions.is(has_table_privilege('anon', 'public.lister_verification_documents', 'select'), false, 'anonymous users cannot query private CNIC metadata');
select extensions.is((select count(*) from storage.objects where bucket_id = 'verification-docs'), 0::bigint, 'anonymous users cannot read private CNIC images');

reset role;
select * from extensions.finish();
rollback;
