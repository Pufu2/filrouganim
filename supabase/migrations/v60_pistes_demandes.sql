-- v60 : les demandes restées sans structure reçoivent une fois, 2 jours après, un e-mail de pistes (outils/abonnements.py)
alter table public.demandes add column if not exists pistes_le timestamptz;
grant select, update (notifiees, pistes_le) on public.demandes to service_role;
