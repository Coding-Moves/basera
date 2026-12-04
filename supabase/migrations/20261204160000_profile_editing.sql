create or replace function public.update_my_profile(
  p_full_name text,
  p_phone text,
  p_business_name text default null,
  p_about text default null
)
returns void
language plpgsql
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Sign in to update your profile.' using errcode = '42501';
  end if;

  update public.profiles
  set full_name = nullif(btrim(p_full_name), ''),
      phone = nullif(btrim(p_phone), '')
  where id = (select auth.uid());

  if not found then
    raise exception 'Your profile could not be found.' using errcode = 'P0002';
  end if;

  -- A normal account may pass business details, but can only affect its own
  -- lister row. Profile and business edits share one transaction.
  if p_business_name is not null then
    update public.dealers
    set business_name = btrim(p_business_name),
        about = nullif(btrim(p_about), '')
    where profile_id = (select auth.uid());
  end if;
end;
$$;

revoke all on function public.update_my_profile(text, text, text, text) from public, anon;
grant execute on function public.update_my_profile(text, text, text, text) to authenticated;
