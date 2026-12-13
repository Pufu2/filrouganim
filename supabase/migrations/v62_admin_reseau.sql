-- v62 : le tableau de bord « Réseau » de l'administration (statique/js/admin-stats.js, thème Réseau).
-- Ce qu'admin_donnees() n'a pas : les inscrits à la veille des structures, les aperçus envoyés aux structures gratuites
-- et la provenance des inscrits à la lettre (sans leur adresse). Réservé à l'administration, comme admin_donnees().
create or replace function public.admin_reseau() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.est_admin() then raise exception 'Réservé à l''administration.'; end if;
  return jsonb_build_object(
    'veille', (select coalesce(jsonb_agg(jsonb_build_object('id', v.id, 'email', v.email, 'nom', v.nom, 'type', v.type, 'departement', v.departement,
                 'provenance', v.provenance, 'cree_le', v.cree_le, 'confirme_le', v.confirme_le, 'dernier_envoi', v.dernier_envoi) order by v.cree_le desc), '[]')
               from public.veille_structures v),
    'apercues', (select coalesce(jsonb_agg(jsonb_build_object('demande_id', a.demande_id, 'structure_id', a.structure_id, 'prevenue_le', a.prevenue_le)), '[]')
                 from public.demandes_apercues a),
    'lettre', (select coalesce(jsonb_agg(jsonb_build_object('provenance', l.provenance, 'publics', l.publics, 'cree_le', l.cree_le, 'confirme_le', l.confirme_le)), '[]')
               from public.lettre_inscrits l)
  );
end $$;
revoke all on function public.admin_reseau() from public, anon;
grant execute on function public.admin_reseau() to authenticated;
