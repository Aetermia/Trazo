-- Author-visible report counter per place (SPEC phase 8): aggregates only.
-- Definer view (owner = postgres) so RLS of place_reports does not hide
-- other users' reports; exposes only aggregate counts, never report rows.

create or replace view place_report_counts as
select
  place_id,
  count(*) as reports_count
from place_reports
group by place_id;
