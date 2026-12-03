create or replace function public.update_listing(
  p_listing_id uuid,
  p_listing jsonb,
  p_address_line text,
  p_photos jsonb
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_status public.listing_status;
  v_photo_count integer;
  v_path text;
  v_photo jsonb;
  v_photo_id uuid;
  v_sort integer;
  v_lat double precision;
  v_lng double precision;
  v_captured_at timestamptz;
  v_path_prefix text := v_user_id::text || '/' || p_listing_id::text || '/';
begin
  if v_user_id is null or (select private.current_user_role()) is distinct from 'dealer' then
    raise exception 'Only a signed-in owner or dealer can edit a listing.' using errcode = '42501';
  end if;

  select l.status into v_status
  from public.listings l
  where l.id = p_listing_id and l.dealer_id = v_user_id
  for update;
  if not found or v_status not in ('draft', 'active') then
    raise exception 'Only your draft or active listings can be edited.' using errcode = '42501';
  end if;

  if p_listing is null or jsonb_typeof(p_listing) is distinct from 'object' then
    raise exception 'Listing details are missing.' using errcode = '22023';
  end if;
  if p_photos is null or jsonb_typeof(p_photos) is distinct from 'array' then
    raise exception 'Choose between four and twelve home photos.' using errcode = '22023';
  end if;
  v_photo_count := jsonb_array_length(p_photos);
  if v_photo_count < 4 or v_photo_count > 12 then
    raise exception 'A listing needs between four and twelve photos.' using errcode = '23514';
  end if;
  if p_address_line is null or char_length(trim(p_address_line)) not between 4 and 300 then
    raise exception 'Enter a private street address between 4 and 300 characters.' using errcode = '22023';
  end if;

  if (select count(distinct item.value ->> 'path') from jsonb_array_elements(p_photos) as item) <> v_photo_count then
    raise exception 'A photo cannot be included more than once.' using errcode = '23505';
  end if;

  for v_photo in select item.value from jsonb_array_elements(p_photos) as item loop
    v_path := v_photo ->> 'path';
    if v_path is null or left(v_path, char_length(v_path_prefix)) <> v_path_prefix then
      raise exception 'Each photo must belong to this listing.' using errcode = '42501';
    end if;
    if not exists (
      select 1 from storage.objects o
      where o.bucket_id = 'listing-photos' and o.name = v_path
    ) then
      raise exception 'Upload each photo before saving the listing.' using errcode = '22023';
    end if;
  end loop;

  update public.listings
  set title = trim(p_listing ->> 'title'),
      type = (p_listing ->> 'type')::public.property_type,
      area_id = (p_listing ->> 'area_id')::uuid,
      rent = (p_listing ->> 'rent')::integer,
      advance = (p_listing ->> 'advance')::integer,
      beds = (p_listing ->> 'beds')::smallint,
      baths = (p_listing ->> 'baths')::smallint,
      size_text = nullif(trim(p_listing ->> 'size_text'), ''),
      furnishing = (p_listing ->> 'furnishing')::public.furnishing,
      amenities = array(select jsonb_array_elements_text(coalesce(p_listing -> 'amenities', '[]'::jsonb))),
      about = nullif(trim(p_listing ->> 'about'), '')
  where id = p_listing_id and dealer_id = v_user_id;

  insert into public.listing_private_details (listing_id, address_line)
  values (p_listing_id, trim(p_address_line))
  on conflict (listing_id) do update
  set address_line = excluded.address_line,
      updated_at = now();

  delete from public.listing_photos lp
  where lp.listing_id = p_listing_id
    and not exists (
      select 1 from jsonb_array_elements(p_photos) as item
      where item.value ->> 'path' = lp.path
    );

  update public.listing_photos
  set sort = sort + 100
  where listing_id = p_listing_id;

  for v_photo, v_sort in
    select item.value, (item.ordinality - 1)::integer
    from jsonb_array_elements(p_photos) with ordinality as item
    order by item.ordinality
  loop
    v_path := v_photo ->> 'path';
    select lp.id into v_photo_id
    from public.listing_photos lp
    where lp.listing_id = p_listing_id and lp.path = v_path;

    if found then
      update public.listing_photos set sort = v_sort where id = v_photo_id;
    else
      insert into public.listing_photos (listing_id, path, sort)
      values (p_listing_id, v_path, v_sort)
      returning id into v_photo_id;
    end if;

    if nullif(v_photo ->> 'lat', '') is not null and nullif(v_photo ->> 'lng', '') is not null then
      v_lat := (v_photo ->> 'lat')::double precision;
      v_lng := (v_photo ->> 'lng')::double precision;
      v_captured_at := nullif(v_photo ->> 'captured_at', '')::timestamptz;
      insert into public.listing_photo_capture_metadata (photo_id, lat, lng, captured_at)
      values (v_photo_id, v_lat, v_lng, v_captured_at)
      on conflict (photo_id) do update
      set lat = excluded.lat,
          lng = excluded.lng,
          captured_at = excluded.captured_at;
    end if;
  end loop;
end;
$$;

revoke all on function public.update_listing(uuid, jsonb, text, jsonb) from public, anon;
grant execute on function public.update_listing(uuid, jsonb, text, jsonb) to authenticated;
