-- ========================================================
-- SCHEMA SQL PARA SUPABASE - CASAMENTO & CASA NOVA
-- Schema customizado: "sistema-casamento"
-- Gabriel & Eliza
-- ========================================================

-- 1. Criar o schema se não existir
CREATE SCHEMA IF NOT EXISTS "sistema-casamento";

-- 2. Tabela de Configurações do Casal
CREATE TABLE IF NOT EXISTS "sistema-casamento".settings (
  id TEXT PRIMARY KEY DEFAULT 'current',
  couple_name TEXT NOT NULL DEFAULT 'Gabriel & Eliza',
  wedding_date DATE NOT NULL DEFAULT '2026-11-20',
  wedding_budget NUMERIC(12, 2) NOT NULL DEFAULT 45000.00,
  home_budget NUMERIC(12, 2) NOT NULL DEFAULT 30000.00,
  couple_passcode TEXT DEFAULT '1234',
  gemini_api_key TEXT DEFAULT '',
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

INSERT INTO "sistema-casamento".settings (id, couple_name, wedding_date, wedding_budget, home_budget, couple_passcode)
VALUES ('current', 'Gabriel & Eliza', '2026-11-20', 45000.00, 30000.00, '1234')
ON CONFLICT (id) DO NOTHING;

-- 3. Tabela de Contratos do Casamento
CREATE TABLE IF NOT EXISTS "sistema-casamento".wedding_contracts (
  id TEXT PRIMARY KEY,
  category TEXT NOT NULL,
  vendor_name TEXT NOT NULL,
  total_amount NUMERIC(12, 2) NOT NULL,
  down_payment NUMERIC(12, 2) DEFAULT 0.00,
  contact_name TEXT,
  contact_phone TEXT,
  notes TEXT,
  installments JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. Tabela de Produtos da Casa Nova
CREATE TABLE IF NOT EXISTS "sistema-casamento".home_products (
  id TEXT PRIMARY KEY,
  room TEXT NOT NULL,
  name TEXT NOT NULL,
  estimated_price NUMERIC(12, 2) NOT NULL,
  paid_price NUMERIC(12, 2),
  status TEXT NOT NULL DEFAULT 'wishlist',
  priority TEXT NOT NULL DEFAULT 'Alta',
  brand_or_model TEXT,
  specs TEXT,
  store_link TEXT,
  image_url TEXT,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  purchased_at DATE
);

-- 5. Tabela de Disputas de Compra (IA)
CREATE TABLE IF NOT EXISTS "sistema-casamento".item_disputes (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  room TEXT NOT NULL,
  option_a JSONB NOT NULL,
  option_b JSONB NOT NULL,
  decision_status TEXT NOT NULL DEFAULT 'open',
  ai_verdict JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 6. Habilitar Permissões Públicas
ALTER TABLE "sistema-casamento".settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE "sistema-casamento".wedding_contracts ENABLE ROW LEVEL SECURITY;
ALTER TABLE "sistema-casamento".home_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE "sistema-casamento".item_disputes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Acesso público configurações" ON "sistema-casamento".settings FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Acesso público contratos casamento" ON "sistema-casamento".wedding_contracts FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Acesso público produtos casa" ON "sistema-casamento".home_products FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Acesso público disputas" ON "sistema-casamento".item_disputes FOR ALL USING (true) WITH CHECK (true);

-- Conceder uso do schema para o papel anônimo (anon) e autenticado (authenticated)
GRANT USAGE ON SCHEMA "sistema-casamento" TO anon, authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA "sistema-casamento" TO anon, authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA "sistema-casamento" TO anon, authenticated;
