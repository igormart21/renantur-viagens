-- 0013 — Vitrines do site (ofertas, destaques, menu por destino) e calendário de viagens.
-- Cada saída continua sendo um pacote próprio (vendas, vagas e rooming list dependem disso);
-- o campo "destination" agrupa as várias saídas de um mesmo destino nos menus.
-- Rodar no Supabase → SQL Editor. Pode ser executado mais de uma vez.

-- Classificação (menu) -----------------------------------------
alter table public.packages add column if not exists modality    text not null default 'pacote';   -- bate-volta | rodoviaria | aerea | internacional | pacote | cruzeiro
alter table public.packages add column if not exists scope       text not null default 'nacional'; -- nacional | internacional
alter table public.packages add column if not exists destination text not null default '';         -- ex.: Maceió, Chile (agrupa as saídas no menu)

-- Vitrines -----------------------------------------------------
alter table public.packages add column if not exists is_offer    boolean not null default false; -- página "Ofertas de viagens"
alter table public.packages add column if not exists offer_until date;                           -- oferta sai da vitrine depois desta data
alter table public.packages add column if not exists featured    boolean not null default false; -- "Destacar na página inicial"
alter table public.packages add column if not exists in_calendar boolean not null default true;  -- "Incluir no calendário"
alter table public.packages add column if not exists last_seats  boolean not null default false; -- força o selo "Últimas vagas"

-- Calendário: retorno e preço no cartão (o carnê usa entry/installments/monthly; à vista usa total)
alter table public.packages add column if not exists return_date       date;
alter table public.packages add column if not exists card_installments int not null default 0;
alter table public.packages add column if not exists card_monthly      text not null default '';

-- Preenche os pacotes que já existem a partir da categoria antiga (só onde ainda está no padrão)
update public.packages set scope = 'internacional'
  where scope = 'nacional' and category = 'Internacional';

update public.packages set modality = case
    when category = 'Cruzeiros' then 'cruzeiro'
    when kind = 'operadora' then 'pacote'
    when category = 'Rodoviários' then 'rodoviaria'
    when category = 'Aéreos' then 'aerea'
    when category = 'Internacional' then 'internacional'
    else 'pacote'
  end
  where modality = 'pacote';

update public.packages set destination = btrim(location)
  where destination = '';

-- Os pacotes atuais continuam aparecendo na home (novos só aparecem se marcados)
update public.packages set featured = true
  where created_at < now() and featured = false
    and not exists (select 1 from public.packages p2 where p2.featured);

-- Ajustes iniciais dos 10 pacotes atuais (só se ainda não foram editados no painel).
-- Nomes curtos para o menu "Pacotes nacionais/internacionais"; podem ser trocados em
-- Pacotes → editar → "Destino no menu".
update public.packages set scope = 'internacional', modality = 'internacional', category = 'Internacional'
  where id = 15 and btrim(location) = 'Chile' and scope = 'nacional';
update public.packages as p set destination = v.dest
  from (values
    (13, 'Foz do Iguaçu'), (22, 'Foz do Iguaçu'),
    (16, 'São Luís e Lençóis Maranhenses'),
    (17, 'Belo Horizonte e Vitória'),
    (18, 'Curitiba'),
    (19, 'Porto de Galinhas'),
    (20, 'Punta Cana'),
    (21, 'Cruzeiro pelo litoral brasileiro')
  ) as v(id, dest)
  where p.id = v.id and p.destination = btrim(p.location);
