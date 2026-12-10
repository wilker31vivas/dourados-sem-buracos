-- Single source of truth for the neighborhood selector and the public filters.
-- reports.neighborhood stays TEXT (as defined in the README model); the service
-- validates the submitted name against this table.

CREATE TABLE neighborhoods (
  id   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE
);

INSERT INTO neighborhoods (name) VALUES
  ('Centro'),
  ('Centro-Sul'),
  ('Jardim Aclimação'),
  ('Jardim Alvorada'),
  ('Jardim América'),
  ('Jardim Aparecida'),
  ('Jardim Bonfim'),
  ('Jardim Copas'),
  ('Jardim Cruzeiro'),
  ('Jardim Glória'),
  ('Jardim Ipê'),
  ('Jardim Íris'),
  ('Jardim Mandacaru'),
  ('Jardim Monte Alegre'),
  ('Jardim Palmeiras'),
  ('Jardim Paraíso'),
  ('Jardim Pérola'),
  ('Jardim Primavera'),
  ('Jardim São Paulo'),
  ('Jardim Serra Morena'),
  ('Jardim Três Lagoas'),
  ('Jardim 14 de Julho'),
  ('Nossa Senhora Aparecida'),
  ('Santa Terezinha'),
  ('Vila Braun'),
  ('Vila Caiçara'),
  ('Vila Dourados'),
  ('Vila Ipiranga'),
  ('Vila Mineira'),
  ('Vila Santo Antônio')
ON CONFLICT (name) DO NOTHING;

CREATE INDEX neighborhoods_name_idx ON neighborhoods (name);
