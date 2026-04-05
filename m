-- ============================================================
--  Products Table — Multi-product scale-up migration
--  Run in Supabase SQL Editor after supabase_setup.sql
-- ============================================================

-- 1. Products table
CREATE TABLE IF NOT EXISTS products (
  id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
  slug            TEXT          NOT NULL UNIQUE,   -- URL-friendly key e.g. "red-sneakers-size42"
  name            TEXT          NOT NULL,
  description     TEXT,
  base_price      DECIMAL(12,2) NOT NULL CHECK (base_price >= 0),
  is_active       BOOLEAN       NOT NULL DEFAULT true,
  image_url       TEXT,
  created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TRIGGER products_updated_at
  BEFORE UPDATE ON products
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- 2. Product variants (e.g. sizes, colours) — optional per product
CREATE TABLE IF NOT EXISTS product_variants (
  id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id      UUID          NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  label           TEXT          NOT NULL,           -- "Size 42", "Blue"
  price_modifier  DECIMAL(12,2) NOT NULL DEFAULT 0, -- +/- adjustment on top of base_price
  stock           INTEGER,                          -- NULL = unlimited
  is_active       BOOLEAN       NOT NULL DEFAULT true,
  created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_variants_product ON product_variants (product_id);

-- 3. Add product_id FK to orders table (backwards-compatible — nullable)
ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS product_id UUID REFERENCES products(id);

CREATE INDEX IF NOT EXISTS idx_orders_product ON orders (product_id);

-- 4. RLS
ALTER TABLE products          ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_variants  ENABLE ROW LEVEL SECURITY;

-- Anyone can read active products (for the storefront)
CREATE POLICY "public_read_active_products"
  ON products FOR SELECT TO anon
  USING (is_active = true);

CREATE POLICY "public_read_active_variants"
  ON product_variants FOR SELECT TO anon
  USING (is_active = true);

-- Only authenticated (admin) can write
CREATE POLICY "admin_full_access_products"
  ON products FOR ALL TO authenticated
  USING (true) WITH CHECK (true);

CREATE POLICY "admin_full_access_variants"
  ON product_variants FOR ALL TO authenticated
  USING (true) WITH CHECK (true);

-- 5. Seed a default product (matches original single-product setup)
INSERT INTO products (slug, name, description, base_price)
VALUES (
  'main-product',
  'Main Product',
  'The flagship product on your sales funnel.',
  15000.00
)
ON CONFLICT (slug) DO NOTHING;