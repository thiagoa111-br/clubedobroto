CREATE TABLE IF NOT EXISTS clientes (
  id SERIAL PRIMARY KEY,
  nome VARCHAR(150) NOT NULL,
  email VARCHAR(180) NOT NULL UNIQUE,
  whatsapp VARCHAR(30) NOT NULL,
  senha_hash TEXT NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'customer',
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE clientes
  ADD COLUMN IF NOT EXISTS role VARCHAR(20) NOT NULL DEFAULT 'customer';

ALTER TABLE clientes
  ADD COLUMN IF NOT EXISTS delivery_address TEXT,
  ADD COLUMN IF NOT EXISTS delivery_number VARCHAR(30),
  ADD COLUMN IF NOT EXISTS delivery_complement VARCHAR(120),
  ADD COLUMN IF NOT EXISTS delivery_reference VARCHAR(200),
  ADD COLUMN IF NOT EXISTS delivery_phone VARCHAR(30),
  ADD COLUMN IF NOT EXISTS delivery_latitude NUMERIC(10, 7),
  ADD COLUMN IF NOT EXISTS delivery_longitude NUMERIC(10, 7),
  ADD COLUMN IF NOT EXISTS delivery_maps_url TEXT;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'clientes_role_check'
      AND conrelid = 'public.clientes'::regclass
  ) THEN
    ALTER TABLE clientes
      ADD CONSTRAINT clientes_role_check
      CHECK (role IN ('customer', 'editor', 'admin'));
  END IF;
END
$$;

CREATE TABLE IF NOT EXISTS produtos (
  id SERIAL PRIMARY KEY,
  nome VARCHAR(150) NOT NULL,
  descricao TEXT,
  categoria VARCHAR(50),
  preco NUMERIC(10, 2) NOT NULL,
  imagem_url TEXT,
  ativo BOOLEAN NOT NULL DEFAULT TRUE,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE produtos
  ADD COLUMN IF NOT EXISTS ativo BOOLEAN NOT NULL DEFAULT TRUE;

CREATE TABLE IF NOT EXISTS pedidos (
  id SERIAL PRIMARY KEY,
  cliente_id INTEGER NOT NULL REFERENCES clientes(id),
  itens JSONB NOT NULL,
  valor_total NUMERIC(10, 2) NOT NULL,
  status VARCHAR(50) NOT NULL DEFAULT 'Reservado',
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
