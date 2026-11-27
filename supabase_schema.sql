-- ========================================================
-- SCHEMA SQL PARA SUPABASE - CASAMENTO & CASA NOVA
-- Gabriel & Eliza
-- ========================================================
-- Execute este script no SQL Editor do seu projeto Supabase
-- (Dashboard do Supabase -> SQL Editor -> New Query -> Run)

-- 1. Tabela de Configurações do Casal
CREATE TABLE IF NOT EXISTS settings (
  id TEXT PRIMARY KEY DEFAULT 'current',
  couple_name TEXT NOT NULL DEFAULT 'Gabriel & Eliza',
  wedding_date DATE NOT NULL DEFAULT '2026-11-20',
  wedding_budget NUMERIC(12, 2) NOT NULL DEFAULT 45000.00,
  home_budget NUMERIC(12, 2) NOT NULL DEFAULT 30000.00,
  couple_passcode TEXT DEFAULT '1234',
  gemini_api_key TEXT DEFAULT '',
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Inserir dados padrão de configuração se não existir
INSERT INTO settings (id, couple_name, wedding_date, wedding_budget, home_budget, couple_passcode)
VALUES ('current', 'Gabriel & Eliza', '2026-11-20', 45000.00, 30000.00, '1234')
ON CONFLICT (id) DO NOTHING;

-- 2. Tabela de Contratos do Casamento (Fornecedores e Serviços)
CREATE TABLE IF NOT EXISTS wedding_contracts (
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

-- 3. Tabela de Produtos da Casa Nova
CREATE TABLE IF NOT EXISTS home_products (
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

-- 4. Tabela de Disputas de Compra (Comparativos Inteligentes com IA)
CREATE TABLE IF NOT EXISTS item_disputes (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  room TEXT NOT NULL,
  option_a JSONB NOT NULL,
  option_b JSONB NOT NULL,
  decision_status TEXT NOT NULL DEFAULT 'open',
  ai_verdict JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ========================================================
-- POLÍTICAS DE ACESSO (Row Level Security - RLS)
-- Permite leitura e escrita anônima com a anon key do casal
-- ========================================================

ALTER TABLE settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE wedding_contracts ENABLE ROW LEVEL SECURITY;
ALTER TABLE home_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE item_disputes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Acesso público configurações" ON settings FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Acesso público contratos casamento" ON wedding_contracts FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Acesso público produtos casa" ON home_products FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Acesso público disputas" ON item_disputes FOR ALL USING (true) WITH CHECK (true);
