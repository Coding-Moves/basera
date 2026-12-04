insert into public.packages (code, name, price_month, listings_limit, boosts_limit, seats)
values ('starter', 'Starter', 0, 5, 0, 1)
on conflict (code) do update
set listings_limit = excluded.listings_limit;
