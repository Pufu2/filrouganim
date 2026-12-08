-- v59 : la lettre d'information (animateurs, structures). Double confirmation : inscrire_lettre() garde l'adresse
-- en attente et envoie « Confirmez votre inscription » ; seule une adresse confirmée reçoit la lettre
-- (outils/lettre.py). Une adresse jamais confirmée est effacée au bout de 7 jours. Désinscription en un clic.
create table if not exists public.lettre_inscrits (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (char_length(email) <= 200),
  publics text[] not null default '{}' check (publics <@ array['animateurs','structures']::text[] and cardinality(publics) between 1 and 2),
  jeton text not null unique default replace(gen_random_uuid()::text, '-', ''),
  provenance text check (char_length(provenance) <= 120),
  cree_le timestamptz not null default now(),
  confirmation_envoyee_le timestamptz,
  confirme_le timestamptz,
  dernier_envoi timestamptz,
  derniere_lettre text
);
alter table public.lettre_inscrits enable row level security;
revoke all on public.lettre_inscrits from anon, authenticated;
grant select, update on public.lettre_inscrits to service_role;

create or replace function public.mail_confirmer_lettre(em text, j text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare lien text := 'https://filrouganim.fr/lettre/?confirmer=' || j; arret text := 'https://filrouganim.fr/lettre/?arreter=' || j;
begin
  return public.envoyer_mail(em, 'Confirmez votre inscription à la lettre Fil Roug''Anim',
    E'Bonjour,\n\nVous avez demandé à recevoir la lettre de Fil Roug''Anim.\n\nConfirmez votre adresse : ' || lien
      || E'\n\nSans confirmation, rien ne vous sera envoyé et votre adresse sera effacée dans 7 jours. Ce n''était pas vous ? Ignorez cet e-mail, ou effacez tout de suite votre adresse : ' || arret || E'\n\nL''équipe Fil Roug''Anim',
    '<p>Bonjour,</p><p>Vous avez demandé à recevoir la lettre de Fil Roug''Anim.</p>'
      || '<p><a href="' || lien || '" style="display:inline-block;background:#d61f35;color:#fff;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:bold">Confirmer mon inscription</a></p>'
      || '<p>Une lettre de temps en temps, jamais de publicité. Un lien en bas de chaque lettre vous désinscrit. Sans confirmation, rien ne vous sera envoyé et votre adresse sera effacée dans 7 jours.</p>'
      || '<p style="color:#6b6264;font-size:13px">Ce n''était pas vous ? Ignorez cet e-mail, ou <a href="' || arret || '">effacez votre adresse</a>.</p>');
end $$;

create or replace function public.inscrire_lettre(email text, publics text[], provenance text default null) returns text
language plpgsql security definer set search_path = '' as $$
declare em text := lower(trim(email)); p text[]; r public.lettre_inscrits;
begin
  if em !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or char_length(em) > 200 then raise exception 'Votre adresse e-mail semble incomplète.'; end if;
  select coalesce(array_agg(distinct x order by x), '{}') into p from unnest(coalesce(publics, '{}')) x where x in ('animateurs', 'structures');
  if cardinality(p) = 0 then raise exception 'Choisissez au moins une lettre.'; end if;
  if (select count(*) from public.lettre_inscrits where cree_le > now() - interval '1 hour') > 200 then raise exception 'Trop d''inscriptions en ce moment : réessayez dans une heure.'; end if;
  select * into r from public.lettre_inscrits l where l.email = em;
  if r.id is null then
    insert into public.lettre_inscrits (email, publics, provenance) values (em, p, left(provenance, 120)) returning * into r;
  elsif r.confirme_le is not null then
    update public.lettre_inscrits set publics = (select array_agg(distinct x order by x) from unnest(r.publics || p) x) where id = r.id;
    return 'deja';
  else
    update public.lettre_inscrits set publics = p where id = r.id;
    if r.confirmation_envoyee_le > now() - interval '10 minutes' then return 'attente'; end if;
  end if;
  if public.mail_confirmer_lettre(em, r.jeton) then
    update public.lettre_inscrits set confirmation_envoyee_le = now() where id = r.id;
  end if;
  return 'envoye';
end $$;

create or replace function public.confirmer_lettre(j text) returns boolean
language sql security definer set search_path = '' as $$
  update public.lettre_inscrits set confirme_le = coalesce(confirme_le, now()) where jeton = j returning true $$;

create or replace function public.desinscrire_lettre(j text) returns boolean
language sql security definer set search_path = '' as $$
  delete from public.lettre_inscrits where jeton = j returning true $$;

create or replace function public.purger_lettre() returns void
language sql security definer set search_path = '' as $$
  delete from public.lettre_inscrits where confirme_le is null and cree_le < now() - interval '7 days' $$;

revoke all on function public.mail_confirmer_lettre(text, text), public.purger_lettre() from public, anon, authenticated;
grant execute on function public.inscrire_lettre(text, text[], text), public.confirmer_lettre(text), public.desinscrire_lettre(text) to anon, authenticated;
select cron.schedule('purger-lettre', '41 4 * * *', 'select public.purger_lettre()');
