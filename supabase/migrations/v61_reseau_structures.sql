-- v61 : le réseau des structures.
-- 1. Les demandes des animateurs suivent la règle des familles : une structure vérifiée, même gratuite, reçoit sa première
--    demande du secteur en entier (structures.demande_offerte, choisie automatiquement) ; les suivantes lui sont signalées
--    par e-mail avec l'aperçu (prénom, poste, ville, périodes), et s'ouvrent avec le Pass ou l'abonnement.
-- 2. La veille des structures (« Recevoir les demandes de mon secteur ») : une adresse, sans compte, double confirmation,
--    un e-mail par semaine avec des CHIFFRES seulement (jamais le détail d'une demande : promesse faite aux candidats).
-- 3. compteurs_secteur(dep) : les chiffres d'un département, pour les pages et les e-mails (aucune donnée personnelle).

-- ---------------------------------------------------------------- 1. demandes : la première offerte, automatiquement
create or replace function public.structures_offertes(z text[], dep text, n integer, pa boolean default false)
returns table(id uuid) language sql stable security definer set search_path = '' as $$
  select s.id from public.structures s
  where s.verifiee and not coalesce(s.abonnement_fin >= current_date, false) and s.demande_offerte is null
    and s.departement = any (z)
    and (pa or not public.est_ehpad(s.id))
  order by (s.departement = dep) desc, s.fondatrice desc, s.cree_le
  limit greatest(0, least(n, 3)) $$;

create or replace function public.envoyer_demande(d jsonb)
returns integer language plpgsql security definer set search_path = '' as $$
declare
  qui uuid := auth.uid();
  z text[] := array(select jsonb_array_elements_text(d -> 'zone'));
  dep text := d ->> 'departement';
  pa boolean := coalesce((d ->> 'personnes_agees')::boolean, false);
  dest uuid[]; off uuid[]; nid bigint;
begin
  if qui is null then raise exception 'Connectez-vous pour envoyer votre demande.'; end if;
  if (select count(*) from public.demandes where candidat_id = qui and cree_le > now() - interval '24 hours') >= 3 then
    raise exception 'Vous avez déjà envoyé 3 demandes aujourd''hui : réessayez demain.';
  end if;
  if not (dep = any (z)) then z := array_prepend(dep, z); end if;
  dest := array(select s.id from public.structures_de_la_zone(z, dep, 3, pa) s);
  off := array(select o.id from public.structures_offertes(z, dep, 3 - cardinality(dest), pa) o);
  insert into public.demandes (candidat_id, prenom, annee_naissance, poste, departement, ville, zone, partout, periodes, dispo_debut, dispo_fin,
                               diplomes, experiences, message, email_contact, seize_ans, destinataires, personnes_agees)
  values (qui, d ->> 'prenom', nullif(d ->> 'annee_naissance', '')::smallint, d ->> 'poste', dep, nullif(d ->> 'ville', ''), z,
          coalesce((d ->> 'partout')::boolean, false),
          array(select jsonb_array_elements_text(coalesce(d -> 'periodes', '[]'))),
          nullif(d ->> 'dispo_debut', '')::date, nullif(d ->> 'dispo_fin', '')::date,
          array(select jsonb_array_elements_text(coalesce(d -> 'diplomes', '[]'))),
          array(select jsonb_array_elements_text(coalesce(d -> 'experiences', '[]'))),
          nullif(d ->> 'message', ''), d ->> 'email_contact', coalesce((d ->> 'seize_ans')::boolean, false), dest || off, pa)
  returning id into nid;
  if cardinality(off) > 0 then
    update public.structures set demande_offerte = nid where id = any (off) and demande_offerte is null;
  end if;
  return cardinality(dest) + cardinality(off);
end $$;

-- ce que le candidat voit avant d'envoyer : les abonnées, puis les structures gratuites à qui la demande sera offerte
create or replace function public.destinataires_possibles(z text[], dep text)
returns table(nom text, ville text, departement text, slug text) language sql stable security definer set search_path = '' as $$
  with a as (select s.id from public.structures_de_la_zone(z, dep, 3) s),
       o as (select x.id from public.structures_offertes(z, dep, 3 - (select count(*) from a)::int) x)
  select s.nom, s.ville, s.departement, case when s.page_publique then s.slug end
  from public.structures s where s.id in (select id from a union all select id from o) $$;

-- les demandes en attente partent chez les abonnées qui arrivent, ou sont offertes à une structure gratuite qui arrive
create or replace function public.relayer_demandes()
returns integer language plpgsql security definer set search_path = '' as $$
declare n integer := 0; r record; dest uuid[]; off uuid[];
begin
  for r in select id, zone, departement, personnes_agees from public.demandes
           where cardinality(destinataires) = 0 and cree_le > now() - interval '30 days' order by cree_le desc loop
    dest := array(select s.id from public.structures_de_la_zone(r.zone, r.departement, 3, coalesce(r.personnes_agees, false)) s);
    off := array(select o.id from public.structures_offertes(r.zone, r.departement, 3 - cardinality(dest), coalesce(r.personnes_agees, false)) o);
    if cardinality(dest) + cardinality(off) > 0 then
      if cardinality(off) > 0 then
        update public.structures set demande_offerte = r.id where id = any (off) and demande_offerte is null;
      end if;
      update public.demandes set destinataires = dest || off where id = r.id;
      n := n + 1;
    end if;
  end loop;
  return n;
end $$;

-- les demandes signalées (aperçu, sans contact) aux structures gratuites dont la demande offerte est déjà utilisée
create table if not exists public.demandes_apercues (
  demande_id bigint not null references public.demandes(id) on delete cascade,
  structure_id uuid not null references public.structures(id) on delete cascade,
  prevenue_le timestamptz not null default now(),
  primary key (demande_id, structure_id)
);
alter table public.demandes_apercues enable row level security;
revoke all on public.demandes_apercues from anon, authenticated;

create or replace function public.prevenir_apercus()
returns integer language plpgsql security definer set search_path = '' as $$
declare st record; r record; n integer := 0; lignes_t text; lignes_h text; k integer; quand text; dernier bigint;
begin
  for st in select s.id, s.nom, s.email_contact, s.departement, s.cree_le from public.structures s
            where s.verifiee and not coalesce(s.abonnement_fin >= current_date, false) and s.demande_offerte is not null and s.email_contact is not null loop
    lignes_t := ''; lignes_h := ''; k := 0;
    for r in select d.id, d.prenom, public.libelle_poste(d.poste) poste, d.ville, d.departement, d.periodes from public.demandes d
             where d.cree_le > now() - interval '30 days' and d.cree_le > st.cree_le - interval '30 days'
               and (d.departement = st.departement or st.departement = any (d.zone))
               and not (st.id = any (coalesce(d.destinataires, '{}')))
               and (not public.est_ehpad(st.id) or d.personnes_agees)
               and not exists (select 1 from public.demandes_apercues a where a.demande_id = d.id and a.structure_id = st.id)
             order by d.cree_le desc limit 10 loop
      quand := array_to_string(array(select case p when 'ete' then 'l''été' when 'petites-vacances' then 'les petites vacances'
        when 'mercredis' then 'les mercredis' when 'periscolaire' then 'le périscolaire' when 'annee' then 'toute l''année' else p end
        from unnest(coalesce(r.periodes, '{}')) p), ', ');
      lignes_t := lignes_t || '- ' || coalesce(r.prenom, 'Un animateur') || ' · ' || r.poste || ' · ' || coalesce(r.ville || ', ', '') || r.departement
                  || case when quand <> '' then ' · ' || quand else '' end || E'\n';
      lignes_h := lignes_h || '<p style="padding:10px 14px;border-left:3px solid #d61f35;background:#fbf8f2;margin:8px 0"><b>'
                  || public.html_txt(coalesce(r.prenom, 'Un animateur')) || '</b> · ' || public.html_txt(r.poste) || '<br>'
                  || public.html_txt(coalesce(r.ville || ', ', '') || r.departement) || case when quand <> '' then ' · ' || public.html_txt(quand) else '' end || '</p>';
      insert into public.demandes_apercues (demande_id, structure_id) values (r.id, st.id) on conflict do nothing;
      k := k + 1;
    end loop;
    continue when k = 0;
    perform public.envoyer_mail(st.email_contact,
      case when k > 1 then k || ' nouvelles demandes d''animateurs dans votre secteur' else 'Une nouvelle demande d''animateur dans votre secteur' end,
      'Bonjour,' || E'\n\n' || case when k > 1 then 'Ces animateurs cherchent' else 'Cet animateur cherche' end || ' un poste près de chez vous :' || E'\n\n' || lignes_t
        || E'\nVotre demande offerte est déjà utilisée : avec le Pass ou l''abonnement, vous lisez leur demande en entier (diplômes, dates, message) et vous leur répondez directement. '
        || 'Votre espace : https://filrouganim.fr/compte/?onglet=abonnement' || E'\n\nL''équipe Fil Roug''Anim',
      public.mail_page('<p>Bonjour,</p><p>' || case when k > 1 then 'Ces animateurs cherchent' else 'Cet animateur cherche' end || ' un poste près de chez vous :</p>' || lignes_h
        || '<p>Votre demande offerte est déjà utilisée : avec le Pass ou l''abonnement, vous lisez leur demande en entier (diplômes, dates, message) et vous leur répondez directement.</p>',
        'Lire les demandes', 'https://filrouganim.fr/compte/?onglet=abonnement'));
    n := n + k;
  end loop;
  return n;
end $$;

revoke all on function public.structures_offertes(text[], text, integer, boolean), public.relayer_demandes(), public.prevenir_apercus() from public, anon, authenticated;
grant execute on function public.relayer_demandes(), public.prevenir_apercus() to service_role;
grant execute on function public.destinataires_possibles(text[], text) to anon, authenticated;
grant execute on function public.envoyer_demande(jsonb) to authenticated;

-- ---------------------------------------------------------------- 2. la veille des structures
create table if not exists public.veille_structures (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (char_length(email) <= 200),
  nom text check (char_length(nom) <= 120),
  type text check (type in ('accueil-de-loisirs', 'collectivite', 'sejours', 'association', 'periscolaire', 'autre')),
  departement text not null check (departement ~ '^([0-9]{2,3}|2A|2B)$'),
  jeton text not null unique default replace(gen_random_uuid()::text, '-', ''),
  provenance text check (char_length(provenance) <= 160),
  cree_le timestamptz not null default now(),
  confirmation_envoyee_le timestamptz,
  confirme_le timestamptz,
  dernier_envoi timestamptz
);
alter table public.veille_structures enable row level security;
revoke all on public.veille_structures from anon, authenticated;
grant select, update (dernier_envoi) on public.veille_structures to service_role;

create or replace function public.inscrire_veille(email text, nom text, type text, departement text, provenance text default null)
returns text language plpgsql security definer set search_path = '' as $$
declare em text := lower(trim(email)); dep text := upper(trim(departement)); r public.veille_structures;
        lien text; arret text;
begin
  if em !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or char_length(em) > 200 then raise exception 'Votre adresse e-mail semble incomplète.'; end if;
  if dep !~ '^([0-9]{2,3}|2A|2B)$' then raise exception 'Choisissez votre département.'; end if;
  if (select count(*) from public.veille_structures where cree_le > now() - interval '1 hour') > 100 then
    raise exception 'Trop d''inscriptions en ce moment : réessayez dans une heure.';
  end if;
  select * into r from public.veille_structures v where v.email = em;
  if r.id is null then
    insert into public.veille_structures (email, nom, type, departement, provenance)
    values (em, left(nullif(trim(nom), ''), 120), case when type in ('accueil-de-loisirs', 'collectivite', 'sejours', 'association', 'periscolaire', 'autre') then type end,
            dep, left(provenance, 160)) returning * into r;
  else
    update public.veille_structures v set nom = coalesce(left(nullif(trim(inscrire_veille.nom), ''), 120), v.nom), departement = dep where v.id = r.id;
    if r.confirme_le is not null then return 'deja'; end if;
    if r.confirmation_envoyee_le > now() - interval '10 minutes' then return 'attente'; end if;
  end if;
  lien := 'https://filrouganim.fr/recruter/veille/?confirmer=' || r.jeton;
  arret := 'https://filrouganim.fr/recruter/veille/?arreter=' || r.jeton;
  if public.envoyer_mail(em, 'Confirmez : les demandes de votre secteur sur Fil Roug''Anim',
       E'Bonjour,\n\nVous avez demandé à recevoir, une fois par semaine, les chiffres des demandes d''animateurs et de familles de votre département sur Fil Roug''Anim.\n\nConfirmez votre adresse : ' || lien
       || E'\n\nSans confirmation, rien ne vous sera envoyé et votre adresse sera effacée dans 7 jours. Ce n''était pas vous ? Ignorez cet e-mail, ou effacez tout de suite votre adresse : ' || arret || E'\n\nL''équipe Fil Roug''Anim',
       public.mail_page('<p>Bonjour,</p><p>Vous avez demandé à recevoir, <b>une fois par semaine</b>, les chiffres des demandes d''animateurs et de familles de votre département sur Fil Roug''Anim.</p>',
         'Confirmer mon adresse', lien,
         '<p>Sans compte et sans engagement : un lien dans chaque e-mail vous désinscrit. Sans confirmation, rien ne vous sera envoyé et votre adresse sera effacée dans 7 jours.</p>'
         || '<p style="color:#6b6264;font-size:13px">Ce n''était pas vous ? Ignorez cet e-mail, ou <a href="' || arret || '">effacez votre adresse</a>.</p>')) then
    update public.veille_structures set confirmation_envoyee_le = now() where id = r.id;
  end if;
  return 'envoye';
end $$;

create or replace function public.confirmer_veille(j text) returns boolean
language sql security definer set search_path = '' as $$
  update public.veille_structures set confirme_le = coalesce(confirme_le, now()) where jeton = j returning true $$;

create or replace function public.desinscrire_veille(j text) returns boolean
language sql security definer set search_path = '' as $$
  delete from public.veille_structures where jeton = j returning true $$;

create or replace function public.purger_veille() returns void
language sql security definer set search_path = '' as $$
  delete from public.veille_structures where confirme_le is null and cree_le < now() - interval '7 days' $$;

revoke all on function public.purger_veille() from public, anon, authenticated;
grant execute on function public.inscrire_veille(text, text, text, text, text), public.confirmer_veille(text), public.desinscrire_veille(text) to anon, authenticated;
select cron.schedule('purger-veille', '43 4 * * *', 'select public.purger_veille()');

-- ---------------------------------------------------------------- 3. les chiffres d'un département (rien de personnel)
create or replace function public.compteurs_secteur(dep text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'stagiaires', (select count(*) from public.demandes d where d.cree_le > now() - interval '60 days' and d.poste = 'animateur-stagiaire'
                    and (d.departement = dep or dep = any (d.zone))),
    'animateurs', (select count(*) from public.demandes d where d.cree_le > now() - interval '60 days' and d.poste <> 'animateur-stagiaire'
                    and (d.departement = dep or dep = any (d.zone))),
    'profils', (select count(*) from public.profils p where p.publie and p.verifie and p.departement = dep),
    'familles', (select count(*) from public.besoins_familles b where b.cree_le > now() - interval '90 days' and b.departement = dep),
    'france', (select count(*) from public.demandes d where d.cree_le > now() - interval '60 days')
              + (select count(*) from public.besoins_familles b where b.cree_le > now() - interval '90 days'),
    'structures', (select count(*) from public.structures s where s.verifiee and s.departement = dep)) $$;
grant execute on function public.compteurs_secteur(text) to anon, authenticated, service_role;
