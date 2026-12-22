CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS products (
  id SERIAL PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  price INTEGER NOT NULL CHECK (price >= 0),
  stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  image_url TEXT NOT NULL DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS orders (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  total INTEGER NOT NULL CHECK (total >= 0),
  status VARCHAR(20) NOT NULL CHECK (status IN ('pending', 'paid', 'failed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS order_items (
  id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id),
  qty INTEGER NOT NULL CHECK (qty >= 1),
  price INTEGER NOT NULL CHECK (price >= 0)
);

CREATE INDEX IF NOT EXISTS idx_products_active_name ON products (is_active, name);
CREATE INDEX IF NOT EXISTS idx_orders_user_created ON orders (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items (order_id);

-- Initial accounts: passwords are generated via bcrypt (cost 10).
-- admin@minipos.local / Admin1234!
-- user@minipos.local  / User1234!
INSERT INTO users (name, email, password_hash, role)
VALUES
  (
    'Admin MiniPos',
    'admin@minipos.local',
    '$2a$10$izGzFOccLTeaYYiXEtUXwul6S.2KfrTGyIOWZFi2vGrSzqqmbW.QS',
    'admin'
  ),
  (
    'Raka Pratama',
    'user@minipos.local',
    '$2a$10$tW0F54sveRO0o32NAYETl.TLCdEJC0R6DSVWk3gVcp01S4vD8/D1a',
    'user'
  )
ON CONFLICT (email) DO NOTHING;

-- 12 initial catalog products (includes 1 out-of-stock item to test F3).
INSERT INTO products (name, description, price, stock, image_url, is_active)
SELECT v.name, v.description, v.price, v.stock, v.image_url, TRUE
FROM (
  VALUES
    ('Kopi Susu Gula Aren', 'Espresso, susu segar, dan gula aren cair 250 ml.', 22000, 24, '/products/kopi-susu.svg'),
    ('Americano Dingin', 'Double shot espresso arabika dengan es batu.', 18000, 30, '/products/americano.svg'),
    ('Matcha Latte', 'Bubuk matcha Jepang dengan susu hangat atau dingin.', 26000, 15, '/products/matcha.svg'),
    ('Teh Tarik Melaka', 'Teh hitam pekat dicampur susu kental manis.', 16000, 20, '/products/teh-tarik.svg'),
    ('Croissant Mentega', 'Pastry berlapis renyah dengan mentega tawar.', 24000, 12, '/products/croissant.svg'),
    ('Roti Bakar Cokelat Keju', 'Dua lembar roti gandum panggang dengan meses dan keju.', 19000, 18, '/products/roti-bakar.svg'),
    ('Nasi Ayam Katsu', 'Nasi hangat, ayam katsu renyah, dan saus teriyaki.', 35000, 10, '/products/ayam-katsu.svg'),
    ('Mie Goreng Spesial', 'Mie goreng bumbu rempah dengan telur mata sapi.', 28000, 14, '/products/mie-goreng.svg'),
    ('Kentang Goreng Ori', 'Kentang potong tebal goreng dengan saus sambal.', 17000, 25, '/products/kentang.svg'),
    ('Air Mineral 600 ml', 'Air mineral dalam kemasan botol dingin.', 6000, 48, '/products/air-mineral.svg'),
    ('Cokelat Panas', 'Minuman cokelat hitam 70% dengan susu.', 23000, 0, '/products/cokelat.svg'),
    ('Donat Gula Halus', 'Donat kentang empuk dengan taburan gula halus.', 12000, 16, '/products/donat.svg')
) AS v(name, description, price, stock, image_url)
WHERE NOT EXISTS (SELECT 1 FROM products LIMIT 1);
