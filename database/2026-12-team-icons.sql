-- SCHOOL BRAWL CUP 2.1 — эмблемы команд.
-- Аддитивная миграция: добавляет необязательные колонки, не меняет
-- существующие данные, не трогает матчи, счёт и архивы.
--
-- Применять сначала на staging. Production — только после проверки
-- и отдельного подтверждения.

alter table public.teams
  add column if not exists team_icon text;

alter table public.tournament_teams
  add column if not exists team_icon text;

comment on column public.teams.team_icon is
  'ID эмблемы команды из каталога shared/team-icons.js. NULL = автоматическая эмблема по номеру команды.';

comment on column public.tournament_teams.team_icon is
  'Снимок эмблемы на момент создания турнира. NULL = автоматическая эмблема по номеру команды.';

-- Проверка после применения (должны появиться две строки).
select table_name, column_name, data_type, is_nullable
from information_schema.columns
where table_schema = 'public'
  and table_name in ('teams', 'tournament_teams')
  and column_name = 'team_icon'
order by table_name;
