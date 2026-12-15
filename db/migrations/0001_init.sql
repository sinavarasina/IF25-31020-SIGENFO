-- SIGENFO Connect 4: Pure PostgreSQL 15+ Schema (Vendor-Neutral)
-- Standard PostgreSQL 15+ schema compatible with any managed or self-hosted Postgres.

create extension if not exists pgcrypto;

create table if not exists players (
  player_id text primary key,
  anon_number bigint generated always as identity unique not null,
  display_name text,
  score integer not null default 0,
  wins_qnet integer not null default 0,
  draws_qnet integer not null default 0,
  wins_linear integer not null default 0,
  games_ranked integer not null default 0,
  best_win_moves smallint,
  updated_at timestamptz not null default now()
);

create index if not exists idx_players_rank
  on players (score desc, wins_qnet desc, best_win_moves asc nulls last, updated_at asc);

create table if not exists match_nonces (
  nonce uuid primary key default gen_random_uuid(),
  player_id text not null,
  model_id text not null check (model_id in ('q-network', 'linear-q')),
  expires_at timestamptz not null
);

create index if not exists idx_match_nonces_expires
  on match_nonces (expires_at);

create table if not exists raw_matches (
  match_id uuid primary key default gen_random_uuid(),
  player_id text not null references players(player_id) on delete cascade,
  moves text not null,
  moves_hash text not null,
  human_side smallint not null check (human_side in (1, 2)),
  model_id text not null check (model_id in ('q-network', 'linear-q')),
  model_episode integer not null,
  outcome text not null check (outcome in ('win', 'lose', 'draw')),
  created_at timestamptz not null default now(),
  consumed_at timestamptz
);

create unique index if not exists idx_raw_matches_player_line
  on raw_matches (player_id, moves_hash);

create index if not exists idx_raw_matches_unconsumed
  on raw_matches (created_at asc)
  where consumed_at is null;

create table if not exists active_models (
  model_id text primary key check (model_id in ('q-network', 'linear-q')),
  episode integer not null,
  artifact jsonb not null,
  updated_at timestamptz not null default now()
);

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
  best_win_moves
from players
where score > 0
order by rank asc
limit 10;

create or replace function cleanup_expired_data()
returns void
language plpgsql
as $$
begin
  delete from raw_matches
  where consumed_at is not null
     or created_at < now() - interval '7 days';

  delete from match_nonces
  where expires_at < now();

  delete from players
  where updated_at < now() - interval '90 days'
    and player_id not in (
      select player_id from players
      order by score desc, wins_qnet desc, best_win_moves asc nulls last, updated_at asc
      limit 100
    );
end;
$$;
