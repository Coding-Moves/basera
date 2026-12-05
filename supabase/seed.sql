insert into public.packages (code, name, price_month, listings_limit, boosts_limit, seats)
values
  ('starter', 'Starter', 0, 10, 0, 1),
  ('standard', 'Standard', 2500, 20, 1, 1),
  ('pro', 'Pro', 6000, 50, 5, 1),
  ('agency', 'Agency', 15000, null, 15, 5)
on conflict (code) do update set
  name = excluded.name,
  price_month = excluded.price_month,
  listings_limit = excluded.listings_limit,
  boosts_limit = excluded.boosts_limit,
  seats = excluded.seats;

insert into public.areas (city, name, slug)
values
  ('Multan', 'Bosan Road', 'bosan-road'),
  ('Multan', 'Cantt', 'cantt'),
  ('Multan', 'Gulgasht', 'gulgasht'),
  ('Multan', 'DHA', 'dha'),
  ('Multan', 'Model Town', 'model-town'),
  ('Multan', 'Shah Rukn-e-Alam', 'shah-rukn-e-alam'),
  ('Multan', 'Wapda Town', 'wapda-town'),
  ('Multan', 'Near NFC IET', 'near-nfc-iet')
on conflict (city, slug) do update set name = excluded.name;
