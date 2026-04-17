-- Green World (COMP7780) database schema
-- Usage:
--   1) CREATE DATABASE greenworld CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
--   2) USE greenworld;
--   3) SOURCE sql/init.sql;

CREATE TABLE IF NOT EXISTS orders (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  customer_name VARCHAR(100) NOT NULL,
  customer_email VARCHAR(255) NOT NULL,
  customer_phone VARCHAR(50) NULL,
  customer_address VARCHAR(255) NULL,
  fulfillment VARCHAR(30) NOT NULL DEFAULT 'delivery',
  currency CHAR(3) NOT NULL DEFAULT 'HKD',
  total_amount DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  status VARCHAR(30) NOT NULL DEFAULT 'CREATED',
  paypal_order_id VARCHAR(64) NULL,
  paypal_capture_json JSON NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_paypal_order_id (paypal_order_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS order_items (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  order_id BIGINT UNSIGNED NOT NULL,
  product_name VARCHAR(200) NOT NULL,
  product_grade VARCHAR(10) NULL,
  unit_price DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  quantity INT NOT NULL DEFAULT 1,
  line_total DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  PRIMARY KEY (id),
  KEY idx_order_id (order_id),
  CONSTRAINT fk_order_items_order_id
    FOREIGN KEY (order_id) REFERENCES orders(id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS products (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  sku VARCHAR(60) NOT NULL,
  name VARCHAR(200) NOT NULL,
  grade VARCHAR(10) NOT NULL,
  price DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  image_file VARCHAR(200) NOT NULL,
  active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_products_sku (sku),
  KEY idx_products_active (active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Seed products (safe to re-run; uses sku as unique key)
INSERT INTO products (sku, name, grade, price, image_file, active) VALUES
  ('shirt-a', 'Organic Cotton Shirt', 'A', 149.00, 'shirt.jpg', 1),
  ('shoes-b', 'Recycled Canvas Sneakers', 'B', 99.00, 'shoes.jpg', 1),
  ('bag-c', 'Vintage Canvas Backpack', 'C', 49.00, 'bag.jpg', 1),
  ('table-a', 'Upcycled Oak Side Table', 'A', 289.00, 'side-table.jpg', 1),
  ('chair-b', 'Solid Wood Dining Chair (Set of 2)', 'B', 459.00, 'chair.jpg', 1),
  ('lamp-a', 'LED Dimmable Desk Lamp', 'A', 89.00, 'lamp.jpg', 1),
  ('book-a', 'Pride and Prejudice (Hardcover)', 'A', 79.00, 'book.jpg', 1),
  ('notebook-b', 'Recycled Paper Notebook (Set of 2)', 'B', 29.00, 'notebook.jpg', 1),
  ('disc-c', 'Vintage Classical Music CD Set', 'C', 39.00, 'disc.jpg', 1)
ON DUPLICATE KEY UPDATE
  name = VALUES(name),
  grade = VALUES(grade),
  price = VALUES(price),
  image_file = VALUES(image_file),
  active = VALUES(active);

