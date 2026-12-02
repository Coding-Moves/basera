-- Allow clients to receive changes used by public and participant dashboards.
-- Row visibility remains controlled by the existing RLS policies.
do $$
declare v_table text;
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then return; end if;
  foreach v_table in array array['listings', 'enquiries', 'visits', 'visit_slots'] loop
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = v_table) then
      execute format('alter publication supabase_realtime add table public.%I', v_table);
    end if;
  end loop;
end;
$$;
