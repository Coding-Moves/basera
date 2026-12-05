begin;

create extension if not exists pgtap with schema extensions;
select extensions.plan(13);

select extensions.is(
  (select count(*)::integer from public.packages),
  4,
  'the catalog has a free plan and three paid lister plans'
);
select extensions.is((select price_month from public.packages where code = 'starter'), 0, 'Starter remains free');
select extensions.is((select listings_limit from public.packages where code = 'starter'), 10, 'Starter retains ten listing slots');
select extensions.is((select price_month from public.packages where code = 'standard'), 2500, 'Standard is priced at Rs 2,500 per month');
select extensions.is((select listings_limit from public.packages where code = 'standard'), 20, 'Standard has more listing slots than Starter');
select extensions.is((select boosts_limit from public.packages where code = 'standard'), 1, 'Standard includes one monthly boost');
select extensions.is((select price_month from public.packages where code = 'pro'), 6000, 'Pro is priced at Rs 6,000 per month');
select extensions.is((select listings_limit from public.packages where code = 'pro'), 50, 'Pro has fifty listing slots');
select extensions.is((select boosts_limit from public.packages where code = 'pro'), 5, 'Pro includes five monthly boosts');
select extensions.is((select price_month from public.packages where code = 'agency'), 15000, 'Agency is priced at Rs 15,000 per month');
select extensions.ok(
  (select listings_limit is null from public.packages where code = 'agency'),
  'Agency has no listing cap'
);
select extensions.is((select boosts_limit from public.packages where code = 'agency'), 15, 'Agency includes fifteen monthly boosts');
select extensions.is((select seats from public.packages where code = 'agency'), 5, 'Agency supports five team accounts');

select * from extensions.finish();
rollback;
