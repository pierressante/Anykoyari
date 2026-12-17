-- ════════════════════════════════════════════════════
--  schema.sql  —  anykoyari by j
--  MySQL equivalent of Cart.js / Product.js / User.js
--  Run once: mysql -u root -p anykoyari < schema.sql
-- ════════════════════════════════════════════════════

-- ── users  (mirrors User.js) ─────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name       VARCHAR(255)        NOT NULL,
  email      VARCHAR(255)        NOT NULL UNIQUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ── products  (mirrors Product.js) ──────────────────
CREATE TABLE IF NOT EXISTS products (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(255)              NOT NULL,
  `desc`        TEXT                      NOT NULL,
  price         DECIMAL(10,2)             NOT NULL,
  category      ENUM('clay','crochet')    NOT NULL,
  image         VARCHAR(500)              NOT NULL,
  in_stock      TINYINT(1) DEFAULT 1,
  customizable  TINYINT(1) DEFAULT 0,
  tags          JSON,                          -- stored as ["tag1","tag2"]
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ── carts  (one row per user) ────────────────────────
CREATE TABLE IF NOT EXISTS carts (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_email VARCHAR(255) NOT NULL UNIQUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_email) REFERENCES users(email)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ── cart_items  (mirrors CartItemSchema) ────────────
CREATE TABLE IF NOT EXISTS cart_items (
  id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  cart_id      INT UNSIGNED NOT NULL,
  product_id   INT UNSIGNED NOT NULL,
  qty          INT UNSIGNED NOT NULL DEFAULT 1,
  custom_color VARCHAR(100)  DEFAULT NULL,
  custom_notes TEXT          DEFAULT NULL,
  UNIQUE KEY uq_cart_product (cart_id, product_id),
  FOREIGN KEY (cart_id)    REFERENCES carts(id)    ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- !! If your table already exists, run these ALTER statements once in phpMyAdmin:
-- ALTER TABLE cart_items ADD COLUMN custom_color VARCHAR(100) DEFAULT NULL;
-- ALTER TABLE cart_items ADD COLUMN custom_notes TEXT DEFAULT NULL;
-- ALTER TABLE orders ADD COLUMN user_id INT UNSIGNED;
-- ALTER TABLE orders ADD FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL;
-- ALTER TABLE orders ADD INDEX idx_user_id (user_id);

-- ── orders  (checkout orders) ──────────────────────────
CREATE TABLE IF NOT EXISTS orders (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_ref     VARCHAR(50)  NOT NULL UNIQUE,
  first_name    VARCHAR(255) NOT NULL,
  last_name     VARCHAR(255) NOT NULL,
  email         VARCHAR(255) NOT NULL,
  phone         VARCHAR(20)  NOT NULL,
  address       TEXT         NOT NULL,
  city          VARCHAR(100) NOT NULL,
  baranggay     VARCHAR(100) NOT NULL,
  zip_code      VARCHAR(10)  NOT NULL,
  notes         TEXT,
  shipping_method ENUM('standard', 'express', 'pickup') DEFAULT 'standard',
  payment_method  ENUM('gcash', 'maya', 'cod', 'bank') DEFAULT 'gcash',
  order_status    ENUM('pending', 'confirmed', 'shipped', 'delivered', 'cancelled') DEFAULT 'pending',
  subtotal      DECIMAL(10,2) NOT NULL,
  shipping_cost DECIMAL(10,2) NOT NULL DEFAULT 0,
  tax           DECIMAL(10,2) NOT NULL DEFAULT 0,
  total_amount  DECIMAL(10,2) NOT NULL,
  proof_of_payment VARCHAR(500),
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_email (email),
  INDEX idx_status (order_status),
  INDEX idx_created (created_at)
) ENGINE=InnoDB;

-- ── order_items  (products in each order) ──────────────
CREATE TABLE IF NOT EXISTS order_items (
  id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_id     INT UNSIGNED NOT NULL,
  product_id   INT UNSIGNED NOT NULL,
  product_name VARCHAR(255) NOT NULL,
  product_price DECIMAL(10,2) NOT NULL,
  quantity     INT UNSIGNED NOT NULL DEFAULT 1,
  total_price  DECIMAL(10,2) NOT NULL,
  category     ENUM('clay','crochet') DEFAULT 'clay',
  custom_color VARCHAR(100) DEFAULT NULL,
  custom_notes TEXT DEFAULT NULL
) ENGINE=InnoDB;
