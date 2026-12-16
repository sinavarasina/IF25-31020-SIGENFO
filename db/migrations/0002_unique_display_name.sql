-- 0002: Clear leaderboard identity.
--
-- 1. display_name becomes unique case-insensitively (including edge
--    whitespace): one name may belong to only one player_id, so the
--    leaderboard no longer shows two different rows with the same name.
-- 2. The leaderboard view also exposes player_id so clients can mark
--    "this row is mine" by ID instead of by name.
--
-- Operational note: the index is built non-concurrently, so writes to the
-- players table are briefly blocked during the build (small table, short
-- impact). The whole migration runs in a single transaction: a mid-way
-- failure means no changes are applied at all.

begin;

-- Trim edge whitespace before dedup so 'Bob' and 'bob ' count as the same.
update players
set display_name = btrim(display_name)
where display_name is not null
  and display_name <> btrim(display_name);

-- Disambiguate existing duplicates: the lowest-scoring row per name
-- (case-insensitive) loses its name and falls back to Anonymous#N.
-- The highest-scoring row keeps the name.
with ranked as (
  select
    player_id,
    row_number() over (
      partition by lower(display_name)
      order by score desc, wins_qnet desc, updated_at asc
    ) as rn
  from players
  where display_name is not null
)
update players
set display_name = null
where player_id in (select player_id from ranked where rn > 1);

-- Unique case-insensitively (via btrim); anonymous (null) rows are exempt.
create unique index if not exists idx_players_display_name_unique
  on players (lower(btrim(display_name)))
  where display_name is not null;

-- View updated: player_id appended at the end of the column list so that
-- create or replace view stays valid on already-running databases.
create or replace view public_leaderboard_top10 as
select
  row_number() over (
    order by score desc, wins_qnet desc, best_win_moves asc nulls last, updated_at asc
  )::integer as rank,
  coalesce(display_name, 'Anonymous#' || anon_number::text) as display_name,
  score,
  wins_qnet,
  draws_qnet,
  wins_linear,
  games_ranked,
  best_win_moves,
  player_id
from players
where score > 0
order by rank asc
limit 10;

commit;
