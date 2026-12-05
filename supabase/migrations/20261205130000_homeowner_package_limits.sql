update public.packages
set name = case code
      when 'starter' then 'Starter'
      when 'standard' then 'Standard'
      when 'pro' then 'Pro'
      when 'agency' then 'Agency'
    end,
    price_month = case code
      when 'starter' then 0
      when 'standard' then 2500
      when 'pro' then 6000
      when 'agency' then 15000
    end,
    listings_limit = case code
      when 'starter' then 10
      when 'standard' then 20
      when 'pro' then 50
      when 'agency' then null
    end,
    boosts_limit = case code
      when 'starter' then 0
      when 'standard' then 1
      when 'pro' then 5
      when 'agency' then 15
    end,
    seats = case code when 'agency' then 5 else 1 end
where code in ('starter', 'standard', 'pro', 'agency');
