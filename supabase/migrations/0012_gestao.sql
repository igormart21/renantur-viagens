-- ============================================================
-- Gestão: administradores, prestadores, finanças dos pacotes e comissões.
-- Custos, margens, comissões e resultados ficam visíveis SOMENTE para
-- administradores (RLS), nunca para o site nem para os demais agentes.
-- ============================================================

-- Administradores (e-mails de login) --------------------------
create table if not exists public.admin_users (
  email text primary key,
  created_at timestamptz default now()
);
insert into public.admin_users (email) values ('igormartins1993@gmail.com') on conflict do nothing;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admin_users where lower(email) = lower(auth.jwt() ->> 'email'));
$$;

alter table public.admin_users enable row level security;
drop policy if exists "admin_read" on public.admin_users;
create policy "admin_read" on public.admin_users for select to authenticated using (true);
drop policy if exists "admin_write" on public.admin_users;
create policy "admin_write" on public.admin_users for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Prestadores e fornecedores ---------------------------------
create table if not exists public.providers (
  id         bigint generated always as identity primary key,
  category   text not null,
  name       text not null,
  city       text not null,
  phone      text not null,
  state      text default '',
  country    text default 'Brasil',
  services   text default '',
  notes      text default '',
  contact    text default '',
  email      text default '',
  address    text default '',
  website    text default '',
  doc        text default '',
  active     boolean not null default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Prestadores vinculados à viagem (saída = pacote) -----------
create table if not exists public.trip_providers (
  id          bigint generated always as identity primary key,
  package_id  bigint not null references public.packages(id) on delete cascade,
  provider_id bigint not null references public.providers(id) on delete cascade,
  service     text default '',
  created_at  timestamptz default now()
);

do $$
declare t text;
begin
  foreach t in array array['providers','trip_providers'] loop
    execute format('alter table public.%I enable row level security;', t);
    execute format('drop policy if exists "auth_all" on public.%I;', t);
    execute format('create policy "auth_all" on public.%I for all to authenticated using (true) with check (true);', t);
  end loop;
end $$;
drop trigger if exists set_updated_at on public.providers;
create trigger set_updated_at before update on public.providers for each row execute function public.set_updated_at();

-- Tipo do pacote (público: só separa os menus) ----------------
alter table public.packages add column if not exists kind text not null default 'renantur'; -- renantur | operadora

-- Finanças do pacote (somente administradores) ---------------
create table if not exists public.package_finance (
  package_id  bigint primary key references public.packages(id) on delete cascade,
  expenses    jsonb not null default '[]'::jsonb,  -- despesas (previsto/realizado)
  lodging     jsonb not null default '{}'::jsonb,  -- hotel, noites, cotações single/duplo
  pricing     jsonb not null default '{}'::jsonb,  -- pagantes, equipe, cortesias, margem
  operator    jsonb not null default '{}'::jsonb,  -- operadora, bloqueio, % e base de comissão
  receipts    jsonb not null default '[]'::jsonb,  -- comissões recebidas [{date, amount, note}]
  status      text not null default 'aberta',      -- aberta | realizada | cancelada
  closed_at   date,                                -- encerramento / fechamento financeiro
  adjustments jsonb not null default '[]'::jsonb,  -- devoluções, custos não recuperados [{description, amount}]
  updated_at  timestamptz default now()
);
alter table public.package_finance enable row level security;
drop policy if exists "admin_all" on public.package_finance;
create policy "admin_all" on public.package_finance for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop trigger if exists set_updated_at on public.package_finance;
create trigger set_updated_at before update on public.package_finance for each row execute function public.set_updated_at();

-- Comissão registrada na venda (somente administradores) -----
-- Gravada pelo banco ao salvar a venda, com o % e a base vigentes naquele momento:
-- mudanças futuras no pacote não alteram vendas já registradas.
create table if not exists public.sale_commissions (
  contract_id     bigint primary key references public.contracts(id) on delete cascade,
  package_id      bigint,
  pct             numeric(6,3) not null default 0,
  base_per_person numeric(12,2),                 -- null = comissão sobre o total da venda
  base            numeric(12,2) not null default 0,
  amount          numeric(12,2) not null default 0,
  created_at      timestamptz default now()
);
alter table public.sale_commissions enable row level security;
drop policy if exists "admin_all" on public.sale_commissions;
create policy "admin_all" on public.sale_commissions for all to authenticated using (public.is_admin()) with check (public.is_admin());

create or replace function public.snapshot_commission()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  old_row sale_commissions;
  op jsonb;
  pct numeric;
  per_person numeric;
  pax int;
  base numeric;
begin
  select * into old_row from sale_commissions where contract_id = new.id;
  if old_row.contract_id is not null and old_row.package_id is not distinct from new.package_id then
    -- Mesma venda/pacote: mantém % e base por pessoa registrados; só atualiza passageiros/valor.
    pct := old_row.pct;
    per_person := old_row.base_per_person;
  else
    delete from sale_commissions where contract_id = new.id;
    select f.operator into op
      from package_finance f join packages p on p.id = f.package_id
     where f.package_id = new.package_id and p.kind = 'operadora';
    if op is null then return new; end if;
    pct := coalesce(nullif(op ->> 'pct', '')::numeric, 0);
    per_person := nullif(op ->> 'base_per_person', '')::numeric;
  end if;
  pax := coalesce((select count(*) from jsonb_array_elements(new.passengers) e
                   where not coalesce((e ->> 'lap')::boolean, false)), 0);
  base := case when per_person is not null then per_person * pax else coalesce(new.total_value, 0) end;
  insert into sale_commissions (contract_id, package_id, pct, base_per_person, base, amount)
  values (new.id, new.package_id, pct, per_person, base, round(base * pct / 100, 2))
  on conflict (contract_id) do update
    set pct = excluded.pct, base_per_person = excluded.base_per_person,
        base = excluded.base, amount = excluded.amount, package_id = excluded.package_id;
  return new;
end;
$$;
drop trigger if exists snapshot_commission on public.contracts;
create trigger snapshot_commission after insert or update of package_id, passengers, total_value on public.contracts
  for each row execute function public.snapshot_commission();

notify pgrst, 'reload schema';
