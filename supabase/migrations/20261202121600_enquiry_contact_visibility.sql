-- A renter explicitly shares their number when requesting a call. Allow only
-- the dealer on that renter's enquiry to read the renter's profile afterward.
create policy profiles_read_after_enquiry on public.profiles
  for select to authenticated
  using (
    (select private.current_user_role()) = 'admin'
    or (
      (select private.current_user_role()) = 'dealer'
      and exists (
        select 1 from public.enquiries e
        where e.tenant_id = profiles.id
          and e.dealer_id = (select auth.uid())
      )
    )
  );
