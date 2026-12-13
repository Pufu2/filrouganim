-- v63 : la page publique d'un profil d'animateur (/profil/<prénom>-<8 premiers caractères de l'id>/), pour le partager.
-- Les pages sont fabriquées chaque heure à partir de profils_resume() ; entre deux fabrications (ou si la page n'existe pas
-- encore), la page /profil/?c=<clé> lit le profil ici. Exactement le même résumé que la liste publique des animateurs,
-- avec les mêmes conditions (publié, résumé public accepté, vérifié) : jamais la ville, l'âge, la présentation ni le contact.
create or replace function public.profil_public(cle text)
returns table(id uuid, prenom text, poste_recherche text, departement text, diplomes text[], recherche text[],
              dispo_debut date, dispo_fin date, cv boolean, qualifs integer, maj_le timestamptz)
language sql stable security definer set search_path = '' as $$
  select p.id, p.prenom, p.poste_recherche, p.departement, p.diplomes, p.recherche, p.dispo_debut, p.dispo_fin,
         p.cv_nom is not null, jsonb_array_length(p.qualifications), p.maj_le
  from public.profils p
  where cle ~ '^[0-9a-f]{8}$' and left(p.id::text, 8) = cle
    and p.publie and p.resume_public and p.verifie
  limit 1
$$;
revoke all on function public.profil_public(text) from public;
grant execute on function public.profil_public(text) to anon, authenticated;

-- pour la fabrication du site : tous les résumés publics (profils_resume() s'arrête à 100)
create or replace function public.profils_a_partager()
returns table(id uuid, prenom text, poste_recherche text, departement text, diplomes text[], recherche text[],
              dispo_debut date, dispo_fin date, cv boolean, qualifs integer, maj_le timestamptz)
language sql stable security definer set search_path = '' as $$
  select p.id, p.prenom, p.poste_recherche, p.departement, p.diplomes, p.recherche, p.dispo_debut, p.dispo_fin,
         p.cv_nom is not null, jsonb_array_length(p.qualifications), p.maj_le
  from public.profils p
  where p.publie and p.resume_public and p.verifie
  order by p.maj_le desc
$$;
revoke all on function public.profils_a_partager() from public;
grant execute on function public.profils_a_partager() to anon, authenticated;
