begin;

create extension if not exists pgtap with schema extensions;
select extensions.plan(33);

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
  'Complete your property profile before publishing. Add your full name, contact phone, public name, introduction, and private CNIC photo.',
  'an existing lister cannot publish a home with an incomplete profile'
);

insert into storage.objects (bucket_id, name)
values
  ('verification-docs', '90000000-0000-0000-0000-000000000001/old-front.png'),
  ('verification-docs', '90000000-0000-0000-0000-000000000001/replacement-front.png'),
  ('verification-docs', '90000000-0000-0000-0000-000000000002/new-front.png'),
  ('verification-docs', '90000000-0000-0000-0000-000000000005/dealer-front.png');

set local role authenticated;
select set_config('request.jwt.claim.role', 'authenticated', true);
select set_config('request.jwt.claim.sub', '90000000-0000-0000-0000-000000000002', true);
select extensions.throws_ok(
  $$select public.create_dealer_profile('New Homeowner', 'owner', '+92 300 1234567', '90000000-0000-0000-0000-000000000002/new-front.png', 'Too short')$$,
  '22023',
  'Add an introduction using 20 to 2,000 characters.',
  'a new lister must complete the public profile introduction'
);
select extensions.throws_ok(
  $$select public.create_dealer_profile('New Homeowner', 'owner', '+92 300 1234567', null, 'A local homeowner renting in Multan')$$,
  '22023',
  'Upload your own CNIC photo before submitting the profile.',
  'a lister profile cannot be created without a CNIC image'
);
select extensions.lives_ok(
  $$select public.create_dealer_profile('New Homeowner', 'owner', '+92 300 1234567', '90000000-0000-0000-0000-000000000002/new-front.png', 'A local homeowner renting in Multan')$$,
  'a signed-in homeowner can create a profile with their private CNIC image'
);
select extensions.is((select status from public.dealers where profile_id = '90000000-0000-0000-0000-000000000002'), 'approved', 'new homeowners can publish without staff review');
select extensions.is((select phone from public.profiles where id = '90000000-0000-0000-0000-000000000002'), '+92 300 1234567', 'the contact phone is saved with the profile');
select extensions.is((select package_code from public.subscriptions where dealer_id = '90000000-0000-0000-0000-000000000002'), 'starter', 'a new lister receives the Starter package');
select extensions.is((select count(*) from public.lister_verification_documents where dealer_id = '90000000-0000-0000-0000-000000000002'), 1::bigint, 'the homeowner CNIC image is attached to the private verification record');
select extensions.throws_ok(
  $$select public.create_dealer_profile('Spoofed Homeowner', 'owner', '+92 300 7654321', '90000000-0000-0000-0000-000000000001/old-front.png', 'A local homeowner renting in Multan')$$,
  '22023',
  'Upload your own CNIC photo before submitting the profile.',
  'a user cannot attach another account’s uploaded file'
);
select extensions.throws_ok(
  $$select public.create_dealer_profile('New Agency', 'agency', '+92 300 1234567', '90000000-0000-0000-0000-000000000002/new-front.png', 'A local rental team')$$,
  '22023',
  'Choose homeowner or property dealer.',
  'new profile setup offers the simple account, homeowner, and property dealer types'
);

select set_config('request.jwt.claim.sub', '90000000-0000-0000-0000-000000000005', true);
select extensions.lives_ok(
  $$select public.create_dealer_profile('Town Rentals', 'dealer', '+92 300 555 1212', '90000000-0000-0000-0000-000000000005/dealer-front.png', 'A rental business serving Multan')$$,
  'a property dealer can create a business profile with their own CNIC image'
);
select extensions.is((select kind from public.dealers where profile_id = '90000000-0000-0000-0000-000000000005'), 'dealer', 'the profile is stored as a property dealer');

select set_config('request.jwt.claim.sub', '90000000-0000-0000-0000-000000000003', true);
select extensions.is((select count(*) from public.lister_verification_documents), 0::bigint, 'another user cannot read private document metadata');
select extensions.is((select count(*) from storage.objects where bucket_id = 'verification-docs'), 0::bigint, 'another user cannot read private CNIC objects');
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
  $$select public.update_lister_verification('+92 301 9876543', '90000000-0000-0000-0000-000000000001/old-front.png')$$,
  'a legacy pending lister can finish verification without recreating the profile'
);
select extensions.is((select phone from public.profiles where id = '90000000-0000-0000-0000-000000000001'), '+92 301 9876543', 'the legacy profile phone is updated');
select extensions.throws_ok(
  $$select public.update_my_profile('Legacy Lister', '+92 301 9876543', 'Legacy Lister Homes', 'Too short')$$,
  '22023',
  'Add an introduction using 20 to 2,000 characters.',
  'a lister cannot leave required public profile information incomplete'
);
select extensions.lives_ok(
  $$select public.update_my_profile('Legacy Lister', '+92 301 9876543', 'Legacy Lister Homes', 'A local property owner sharing a clear rental home listing.')$$,
  'an existing lister can complete their public profile details'
);
select extensions.lives_ok(
  $$select public.save_my_lister_verification_document('90000000-0000-0000-0000-000000000001/replacement-front.png')$$,
  'an existing lister can replace their own private CNIC image from profile settings'
);
select extensions.is((select storage_path from public.lister_verification_documents where dealer_id = '90000000-0000-0000-0000-000000000001'), '90000000-0000-0000-0000-000000000001/replacement-front.png', 'the replacement CNIC image becomes the active private document');
delete from storage.objects where bucket_id = 'verification-docs' and name = '90000000-0000-0000-0000-000000000001/old-front.png';
select extensions.is((select count(*) from storage.objects where bucket_id = 'verification-docs' and name = '90000000-0000-0000-0000-000000000001/old-front.png'), 0::bigint, 'replacing a CNIC image removes the previous private file');
delete from storage.objects where bucket_id = 'verification-docs' and name = '90000000-0000-0000-0000-000000000001/replacement-front.png';
select extensions.is((select count(*) from storage.objects where bucket_id = 'verification-docs' and name = '90000000-0000-0000-0000-000000000001/replacement-front.png'), 1::bigint, 'a lister cannot delete their currently registered CNIC image');

select set_config('request.jwt.claim.sub', '90000000-0000-0000-0000-000000000004', true);
select extensions.lives_ok(
  $$select public.review_dealer('90000000-0000-0000-0000-000000000001', true)$$,
  'an admin can approve a legacy lister after they complete their CNIC record'
);
select extensions.lives_ok(
  $$update public.listings set status = 'active', published_at = now() where id = '90000000-0000-0000-0000-000000000010'$$,
  'a complete, approved lister profile can publish a home'
);
select extensions.lives_ok(
  $$select public.review_dealer('90000000-0000-0000-0000-000000000002', false)$$,
  'an admin can suspend a homeowner account'
);
select extensions.is((select status from public.dealers where profile_id = '90000000-0000-0000-0000-000000000002'), 'suspended', 'admin suspension still stops publishing');

reset role;
set local role anon;
select set_config('request.jwt.claim.role', 'anon', true);
select extensions.is((select count(*) from public.dealers where profile_id = '90000000-0000-0000-0000-000000000005'), 1::bigint, 'the public can find an approved dealer profile');
select extensions.is((select count(*) from public.dealers where profile_id = '90000000-0000-0000-0000-000000000002'), 0::bigint, 'a suspended lister profile is not public');
select extensions.is(has_column_privilege('anon', 'public.dealers', 'cnic_verified', 'select'), false, 'anonymous users cannot read CNIC verification state');
select extensions.is(has_table_privilege('anon', 'public.lister_verification_documents', 'select'), false, 'anonymous users cannot query private CNIC metadata');
select extensions.is((select count(*) from storage.objects where bucket_id = 'verification-docs'), 0::bigint, 'anonymous users cannot read private CNIC images');

reset role;
select * from extensions.finish();
rollback;
