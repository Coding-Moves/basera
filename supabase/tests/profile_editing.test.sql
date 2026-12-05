begin;

create extension if not exists pgtap with schema extensions;
select extensions.plan(11);

insert into auth.users (id, email, aud, role, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data)
values
  ('11000000-0000-0000-0000-000000000001', 'profile-owner@example.test', 'authenticated', 'authenticated', '', now(), '{"provider":"email","providers":["email"]}', '{}'),
  ('11000000-0000-0000-0000-000000000002', 'profile-renter@example.test', 'authenticated', 'authenticated', '', now(), '{"provider":"email","providers":["email"]}', '{}');

insert into public.dealers (profile_id, business_name, kind, status, cnic_verified, about)
values ('11000000-0000-0000-0000-000000000001', 'Original Homes', 'owner', 'approved', true, 'Original description');

set local role authenticated;
select set_config('request.jwt.claim.role', 'authenticated', true);
select set_config('request.jwt.claim.sub', '11000000-0000-0000-0000-000000000001', true);

select extensions.lives_ok(
  $$select public.update_my_profile('Amir Homeowner', '+923001112233', 'Amir Rentals', 'Homes I personally manage.')$$,
  'a signed-in owner can update their account and owner profile together'
);
select extensions.is(
  (select full_name from public.profiles where id = '11000000-0000-0000-0000-000000000001'),
  'Amir Homeowner',
  'profile name is saved'
);
select extensions.is(
  (select phone from public.profiles where id = '11000000-0000-0000-0000-000000000001'),
  '+923001112233',
  'profile phone is saved'
);
select extensions.is(
  (select business_name from public.dealers where profile_id = '11000000-0000-0000-0000-000000000001'),
  'Amir Rentals',
  'owner business name is saved'
);
select extensions.is(
  (select about from public.dealers where profile_id = '11000000-0000-0000-0000-000000000001'),
  'Homes I personally manage.',
  'owner description is saved'
);
select extensions.throws_ok(
  $$select public.update_my_profile('Amir Homeowner', '03001234567', 'Amir Rentals', 'Homes I personally manage.')$$,
  '22023',
  'Enter a valid international contact phone number.',
  'a lister cannot save a national number without its country code'
);
select extensions.throws_ok(
  $$select public.update_my_profile('Amir Homeowner', '+1234567890123456', 'Amir Rentals', 'Homes I personally manage.')$$,
  '22023',
  'Enter a valid international contact phone number.',
  'a lister cannot save more than 15 international digits'
);

select set_config('request.jwt.claim.sub', '11000000-0000-0000-0000-000000000002', true);
select extensions.lives_ok(
  $$select public.update_my_profile('Renter Account', '', 'Attempted Other Business', 'Should not change another account')$$,
  'an ordinary signed-in account can edit its own profile'
);
select extensions.is(
  (select full_name from public.profiles where id = '11000000-0000-0000-0000-000000000002'),
  'Renter Account',
  'the renter can edit their own name'
);
select extensions.throws_ok(
  $$select public.update_my_profile('Renter Account', 'letters', null, null)$$,
  '22023',
  'Enter a valid international contact phone number.',
  'a simple account cannot save malformed phone text'
);
select extensions.is(
  (select business_name from public.dealers where profile_id = '11000000-0000-0000-0000-000000000001'),
  'Amir Rentals',
  'a renter cannot change another account owner profile'
);
reset role;

select * from extensions.finish();
rollback;
