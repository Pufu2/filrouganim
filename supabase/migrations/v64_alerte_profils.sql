-- v64 : l'alerte « nouveaux profils » des structures, réglée par la structure elle-même (onglet Candidats).
-- alerte_profils = {"dep": "69", "diplome": "bafa", "cherche": "ete", "rythme": "hebdo" | "quotidien" | "jamais"}
-- null = comme avant : chaque lundi, tous les nouveaux profils du département de la structure.
-- « quotidien » ne sert qu'aux structures abonnées ou au Pass (les autres restent au lundi).
-- alerte_profils_le : le dernier envoi quotidien (écrit par outils/alertes.py avec la clé secrète).
alter table public.structures add column if not exists alerte_profils jsonb;
alter table public.structures add column if not exists alerte_profils_le timestamptz;
alter table public.structures drop constraint if exists alerte_profils_forme;
alter table public.structures add constraint alerte_profils_forme check (
  alerte_profils is null or (
    jsonb_typeof(alerte_profils) = 'object'
    and (alerte_profils - array['dep','diplome','cherche','rythme']) = '{}'::jsonb
    and coalesce(alerte_profils->>'rythme', 'hebdo') in ('hebdo', 'quotidien', 'jamais')
    and coalesce(alerte_profils->>'dep', '') ~ '^([0-9][0-9AB]?[0-9]?)?$'
    and length(coalesce(alerte_profils->>'diplome', '')) <= 40
    and length(coalesce(alerte_profils->>'cherche', '')) <= 40
  )
);
grant update (alerte_profils) on public.structures to authenticated;
