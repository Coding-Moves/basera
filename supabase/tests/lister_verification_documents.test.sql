begin;

create extension if not exists pgtap with schema extensions;
select extensions.plan(17);

insert into auth.users (id, email, aud, role, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data)
values
  ('90000000-0000-0000-0000-000000000001', 'legacy-lister@example.test', 'authenticated', 'authenticated', '', now(), '{"provider":"email","providers":["email"]}', '{}'),
  ('90000000-0000-0000-0000-000000000002', 'new-homeowner@example.test', 'authenticated', 'authenticated', '', now(), '{"provider":"email","providers":["email"]}', '{}'),
  ('90000000-0000-0000-0000-000000000003', 'other-user@example.test', 'authenticated', 'authenticated', '', now(), '{"provider":"email","providers":["email"]}', '{}'),
  ('90000000-0000-0000-0000-000000000004', 'review-admin@example.test', 'authenticated', 'authenticated', '', now(), '{"provider":"email","providers":["email"]}', '{}');

update public.profiles set is_admin = true where id = '90000000-0000-0000-0000-000000000004';
update public.profiles set full_name = 'Legacy Lister' where id = '90000000-0000-0000-0000-000000000001';
insert into public.dealers (profile_id, business_name, kind)
values ('90000000-0000-0000-0000-000000000001', 'Legacy Lister Homes', 'owner');

insert into storage.objects (bucket_id, name)
values
  ('verification-docs', '90000000-0000-0000-0000-000000000001/old-front.png'),
  ('verification-docs', '90000000-0000-0000-0000-000000000002/unused-front.png');
set local role authenticated;
select set_config('request.jwt.claim.role', 'authenticated', true);
select set_config('request.jwt.claim.sub', '90000000-0000-0000-0000-000000000002', true);
select extensions.lives_ok(
  $$select public.create_dealer_profile('New Homeowner', 'owner', '+92 300 1234567', null, 'A local homeowner')$$,
  'a signed-in homeowner can create a profile without an identity document'
);
select extensions.is((select status from public.dealers where profile_id = '90000000-0000-0000-0000-000000000002'), 'approved', 'new homeowners can publish without staff review');
select extensions.is((select cnic_verified from public.dealers where profile_id = '90000000-0000-0000-0000-000000000002'), false, 'CNIC verification is not self-approved');
select extensions.is((select phone from public.profiles where id = '90000000-0000-0000-0000-000000000002'), '+92 300 1234567', 'the contact phone is saved with the profile');
select extensions.is((select package_code from public.subscriptions where dealer_id = '90000000-0000-0000-0000-000000000002'), 'starter', 'a new lister receives the Starter package');
select extensions.is((select count(*) from public.dealer_members where dealer_id = '90000000-0000-0000-0000-000000000002'), 0::bigint, 'homeowner profiles do not create a team membership');
select extensions.is((select count(*) from public.lister_verification_documents where dealer_id = '90000000-0000-0000-0000-000000000002'), 0::bigint, 'a homeowner profile does not require or store an identity document');
select extensions.throws_ok(
  $$select public.create_dealer_profile('Spoofed Homeowner', 'owner', '+92 300 7654321', '90000000-0000-0000-0000-000000000001/old-front.png', null)$$,
  '22023',
  'Upload your own CNIC photo before submitting the profile.',
  'a user cannot attach another account’s uploaded file'
);
select extensions.throws_ok(
  $$select public.create_dealer_profile('New Agency', 'agency', '+92 300 1234567', null, 'A local rental team')$$,
  '22023',
  'Only homeowners can create a listing profile in this version.',
  'the current signup flow does not create agency/team profiles'
);

select set_config('request.jwt.claim.sub', '90000000-0000-0000-0000-000000000003', true);
select extensions.is((select count(*) from public.lister_verification_documents), 0::bigint, 'another user cannot read private document metadata');
select extensions.is((select count(*) from storage.objects where bucket_id = 'verification-docs'), 0::bigint, 'another user cannot read private CNIC objects');

select set_config('request.jwt.claim.sub', '90000000-0000-0000-0000-000000000003', true);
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
select set_config('request.jwt.claim.sub', '90000000-0000-0000-0000-000000000004', true);
select extensions.lives_ok(
  $$select public.review_dealer('90000000-0000-0000-0000-000000000002', false)$$,
  'an admin can suspend an owner account without requiring an identity document'
);
select extensions.is((select status from public.dealers where profile_id = '90000000-0000-0000-0000-000000000002'), 'suspended', 'admin suspension still stops publishing');

select * from extensions.finish();
rollback;
