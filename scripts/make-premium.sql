-- Colocar usuário como Premium
-- Substitua o email se necessário

UPDATE "user"
SET "plan_status" = 'premium',
    "updated_at" = NOW()
WHERE "email" = 'cristian3300@gmail.com';

-- Verificar se aplicou
SELECT "id", "name", "email", "plan_status", "updated_at"
FROM "user"
WHERE "email" = 'cristian3300@gmail.com';
