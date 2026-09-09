-- ============================================================================
-- MIGRATION: Fix Copa 2026 sticker catalog metadata safely
-- ============================================================================
-- Atualiza metadados do catalogo sem apagar stickers nem album_stickers.
-- Mantem IDs e quantidades existentes.
-- ============================================================================

BEGIN;

-- 1. Coca-Cola: renomear CC-LAM1..CC-LAM14 para CC1..CC14 e tirar do album principal.
UPDATE stickers
SET
  code = regexp_replace(code, '^CC-LAM', 'CC'),
  section = 'Coca-Cola',
  group_name = 'Coca-Cola',
  source_section = 'Coca-Cola',
  collection_scope = 'OPTIONAL_EXTRA',
  is_promo = true,
  is_base_album = false,
  sort_order = 980 + substring(code from 'CC-LAM([0-9]+)')::integer,
  updated_at = CURRENT_TIMESTAMP
WHERE collection_id = 2
  AND code ~ '^CC-LAM[0-9]+$';

-- 2. Extras raras: manter stickers, mas fora das secoes de selecoes.
UPDATE stickers
SET
  section = 'Extras raras',
  group_name = 'Extras raras',
  source_section = 'Extra / Base',
  type = 'extra',
  is_promo = false,
  is_base_album = false,
  updated_at = CURRENT_TIMESTAMP
WHERE collection_id = 2
  AND collection_scope = 'OPTIONAL_EXTRA'
  AND code !~ '^CC[0-9]+$';

-- 3. FWC: unificar a nomenclatura visual da secao inicial.
UPDATE stickers
SET
  section = 'FIFA World Cup 2026',
  group_name = 'FIFA World Cup 2026',
  team = 'FIFA World Cup 2026',
  updated_at = CURRENT_TIMESTAMP
WHERE collection_id = 2
  AND code ~ '^FWC[0-9]+$';

-- 4. Collection: total principal correto.
UPDATE collections
SET
  total_stickers = 980,
  version = 'v1-2026-04-28-catalog-fix-2026-05-01',
  updated_at = CURRENT_TIMESTAMP
WHERE id = 2;

-- 5. Garantir que todos os albuns tenham os extras opcionais, sem mexer nas linhas existentes.
INSERT INTO album_stickers (album_id, sticker_id, quantity, is_missing, created_at, updated_at)
SELECT a.id, s.id, 0, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM albums a
JOIN stickers s ON s.collection_id = a.collection_id
WHERE a.collection_id = 2
  AND s.collection_scope = 'OPTIONAL_EXTRA'
ON CONFLICT (album_id, sticker_id) DO NOTHING;

COMMIT;
