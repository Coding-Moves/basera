create or replace function public.request_listing_contact(
  p_listing_id uuid,
  p_kind public.enquiry_kind,
  p_phone text
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_dealer_id uuid;
  v_phone text;
begin
  if v_user_id is null or (select private.current_user_role()) is distinct from 'tenant' then
    raise exception 'Sign in with a renter account to contact this owner.' using errcode = '42501';
  end if;
  if p_kind not in ('call', 'whatsapp') then
    raise exception 'Choose a call or WhatsApp request.' using errcode = '22023';
  end if;
  if p_phone is null or char_length(trim(p_phone)) not between 7 and 32 or trim(p_phone) !~ '^[+0-9() -]{7,32}$' then
    raise exception 'Enter a valid phone number to share with this owner.' using errcode = '22023';
  end if;

  select l.dealer_id into v_dealer_id
  from public.listings l
  where l.id = p_listing_id and l.status = 'active';
  if not found then
    raise exception 'This home is no longer available.' using errcode = 'P0002';
  end if;
  if v_dealer_id = v_user_id then
    raise exception 'You cannot contact yourself about your own listing.' using errcode = '42501';
  end if;

  select nullif(trim(p.phone), '') into v_phone
  from public.profiles p
  where p.id = v_dealer_id;
  if v_phone is null then
    raise exception 'This owner has not added a contact number yet.' using errcode = 'P0002';
  end if;

  update public.profiles set phone = trim(p_phone) where id = v_user_id;

  insert into public.enquiries (listing_id, dealer_id, tenant_id, kind)
  values (p_listing_id, v_dealer_id, v_user_id, p_kind);

  return v_phone;
end;
$$;

revoke all on function public.request_listing_contact(uuid, public.enquiry_kind, text) from public, anon;
grant execute on function public.request_listing_contact(uuid, public.enquiry_kind, text) to authenticated;
