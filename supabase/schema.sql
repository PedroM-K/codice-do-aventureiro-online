-- ============================================================================
-- Códice do Aventureiro Online — Schema PostgreSQL + RLS + Realtime (Supabase)
-- Execute este script no SQL Editor do seu projeto Supabase.
-- Em Authentication > Providers, habilite "Anonymous Sign-Ins" (e Email/Google se desejar).
-- ============================================================================

create extension if not exists pgcrypto;

-- 1. Campanhas do Mestre
create table if not exists public.campaigns (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  dm_user_id uuid not null,
  dm_secret_hash text not null,
  combat_state jsonb not null default '{"active":false,"round":1,"turnIndex":0,"combatants":[]}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_campaigns_code on public.campaigns (code);
create index if not exists idx_campaigns_dm_user_id on public.campaigns (dm_user_id);

-- 2. Jogadores e Fichas Sincronizadas na Campanha
create table if not exists public.campaign_members (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  user_id uuid not null,
  player_name text not null default '',
  sheet_id text not null,
  sheet_data jsonb not null,
  last_editor_role text not null default 'player' check (last_editor_role in ('player', 'dm')),
  online_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (campaign_id, user_id, sheet_id)
);

create index if not exists idx_campaign_members_campaign on public.campaign_members (campaign_id);
create index if not exists idx_campaign_members_user on public.campaign_members (user_id);

-- 3. Feed de Rolagens da Mesa
create table if not exists public.campaign_rolls (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  member_id uuid references public.campaign_members(id) on delete set null,
  user_id uuid not null,
  character_name text not null,
  sender_role text not null default 'player' check (sender_role in ('player', 'dm')),
  roll_data jsonb not null,
  is_secret boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_campaign_rolls_campaign_created
  on public.campaign_rolls (campaign_id, created_at desc);

-- Trigger de updated_at
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Helper sem recursão para verificar se o usuário participa da campanha
create or replace function public.is_campaign_member(p_campaign_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.campaign_members
    where campaign_id = p_campaign_id and user_id = auth.uid()
  );
$$;

grant execute on function public.is_campaign_member(uuid) to authenticated;

drop trigger if exists trg_campaigns_updated_at on public.campaigns;
create trigger trg_campaigns_updated_at
  before update on public.campaigns
  for each row execute function public.touch_updated_at();

drop trigger if exists trg_campaign_members_updated_at on public.campaign_members;
create trigger trg_campaign_members_updated_at
  before update on public.campaign_members
  for each row execute function public.touch_updated_at();

-- RPC: Recuperar campanha usando a Chave Secreta do Mestre (modo sem login)
create or replace function public.claim_campaign_as_dm(p_code text, p_secret_hash text)
returns public.campaigns
language plpgsql
security definer
set search_path = public
as $$
declare
  v_campaign public.campaigns;
begin
  if auth.uid() is null then
    raise exception 'Sessão não autenticada.';
  end if;

  update public.campaigns
     set dm_user_id = auth.uid(),
         updated_at = now()
   where upper(code) = upper(trim(p_code))
     and dm_secret_hash = p_secret_hash
  returning * into v_campaign;

  if v_campaign.id is null then
    raise exception 'Código da campanha ou chave do Mestre inválidos.';
  end if;

  return v_campaign;
end;
$$;

grant execute on function public.claim_campaign_as_dm(text, text) to authenticated;

-- ============================================================================
-- Row Level Security (RLS)
-- ============================================================================

alter table public.campaigns enable row level security;
alter table public.campaign_members enable row level security;
alter table public.campaign_rolls enable row level security;

-- Políticas de campaigns
drop policy if exists "campaigns_select_authenticated" on public.campaigns;
create policy "campaigns_select_authenticated"
  on public.campaigns for select
  to authenticated
  using (true);

drop policy if exists "campaigns_insert_dm" on public.campaigns;
create policy "campaigns_insert_dm"
  on public.campaigns for insert
  to authenticated
  with check (dm_user_id = auth.uid());

drop policy if exists "campaigns_update_dm" on public.campaigns;
create policy "campaigns_update_dm"
  on public.campaigns for update
  to authenticated
  using (dm_user_id = auth.uid())
  with check (dm_user_id = auth.uid());

drop policy if exists "campaigns_delete_dm" on public.campaigns;
create policy "campaigns_delete_dm"
  on public.campaigns for delete
  to authenticated
  using (dm_user_id = auth.uid());

-- Políticas de campaign_members (Jogador edita a própria ficha; Mestre edita qualquer ficha da sua campanha)
drop policy if exists "members_select_self_or_dm" on public.campaign_members;
create policy "members_select_self_or_dm"
  on public.campaign_members for select
  to authenticated
  using (
    user_id = auth.uid()
    or exists (
      select 1 from public.campaigns c
      where c.id = campaign_id and c.dm_user_id = auth.uid()
    )
    or public.is_campaign_member(campaign_id)
  );

drop policy if exists "members_insert_self" on public.campaign_members;
create policy "members_insert_self"
  on public.campaign_members for insert
  to authenticated
  with check (user_id = auth.uid());

drop policy if exists "members_update_self_or_dm" on public.campaign_members;
create policy "members_update_self_or_dm"
  on public.campaign_members for update
  to authenticated
  using (
    user_id = auth.uid()
    or exists (
      select 1 from public.campaigns c
      where c.id = campaign_id and c.dm_user_id = auth.uid()
    )
  );

drop policy if exists "members_delete_self_or_dm" on public.campaign_members;
create policy "members_delete_self_or_dm"
  on public.campaign_members for delete
  to authenticated
  using (
    user_id = auth.uid()
    or exists (
      select 1 from public.campaigns c
      where c.id = campaign_id and c.dm_user_id = auth.uid()
    )
  );

-- Políticas de campaign_rolls (Feed compartilhado com a mesa; rolagens secretas só para Mestre e autor)
drop policy if exists "rolls_select_table_or_secret" on public.campaign_rolls;
create policy "rolls_select_table_or_secret"
  on public.campaign_rolls for select
  to authenticated
  using (
    (
      not is_secret
      and (
        exists (
          select 1 from public.campaigns c
          where c.id = campaign_id and c.dm_user_id = auth.uid()
        )
        or public.is_campaign_member(campaign_id)
      )
    )
    or user_id = auth.uid()
    or exists (
      select 1 from public.campaigns c
      where c.id = campaign_id and c.dm_user_id = auth.uid()
    )
  );

drop policy if exists "rolls_insert_member_or_dm" on public.campaign_rolls;
create policy "rolls_insert_member_or_dm"
  on public.campaign_rolls for insert
  to authenticated
  with check (
    user_id = auth.uid()
    and (
      exists (
        select 1 from public.campaigns c
        where c.id = campaign_id and c.dm_user_id = auth.uid()
      )
      or public.is_campaign_member(campaign_id)
    )
  );

-- ============================================================================
-- Habilitar Realtime nas 3 tabelas
-- ============================================================================
alter publication supabase_realtime add table public.campaigns;
alter publication supabase_realtime add table public.campaign_members;
alter publication supabase_realtime add table public.campaign_rolls;
