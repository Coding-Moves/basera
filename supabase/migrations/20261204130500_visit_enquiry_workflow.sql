begin;

-- Let renters see when a future viewing time has been taken without exposing
-- the visit or renter attached to it. The public sees only the time and the
-- is_booked flag; visit rows remain restricted to their participants.
drop policy visit_slots_read_open on public.visit_slots;
create policy visit_slots_read_public on public.visit_slots
  for select to anon
  using (
    starts_at > now() and exists (
      select 1 from public.dealers as d
      where d.profile_id = dealer_id and d.status = 'approved'
    )
  );
create policy visit_slots_read_authenticated on public.visit_slots
  for select to authenticated
  using (
    (starts_at > now() and exists (
      select 1 from public.dealers as d
      where d.profile_id = dealer_id and d.status = 'approved'
    ))
    or exists (
      select 1 from public.visits as v
      where v.slot_id = visit_slots.id and v.tenant_id = (select auth.uid())
    )
    or (select private.can_manage_dealer(dealer_id))
    or (select private.current_user_is_admin())
  );

create or replace function public.mark_enquiry_handled(p_enquiry_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_dealer_id uuid;
  v_kind public.enquiry_kind;
begin
  select e.dealer_id, e.kind
  into v_dealer_id, v_kind
  from public.enquiries as e
  where e.id = p_enquiry_id
  for update;

  if not found or (select private.can_manage_dealer(v_dealer_id)) is not true then
    raise exception 'That request is not available to your lister team.' using errcode = '42501';
  end if;
  if v_kind = 'visit'::public.enquiry_kind then
    raise exception 'Visit requests are handled with the visit response buttons.' using errcode = '22023';
  end if;

  update public.enquiries
  set state = 'handled'
  where id = p_enquiry_id;
end;
$$;

revoke all on function public.mark_enquiry_handled(uuid) from public, anon;
grant execute on function public.mark_enquiry_handled(uuid) to authenticated;

commit;
