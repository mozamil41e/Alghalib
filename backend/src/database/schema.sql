-- ===========================================
-- Alghalib Workshop Management - Database Schema
-- MySQL 8+
-- ===========================================

CREATE DATABASE IF NOT EXISTS alghalib_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE alghalib_db;

-- ===========================================
-- 1. users
-- ===========================================
CREATE TABLE IF NOT EXISTS users (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(100) NOT NULL,
  username    VARCHAR(50)  NOT NULL UNIQUE,
  password    VARCHAR(255) NOT NULL,
  role        ENUM('admin', 'mechanic', 'receptionist') NOT NULL DEFAULT 'mechanic',
  is_active   BOOLEAN NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ===========================================
-- 2. repair_orders
-- ===========================================
CREATE TABLE IF NOT EXISTS repair_orders (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  repair_number   VARCHAR(20)  NOT NULL UNIQUE,
  name_car        VARCHAR(100) NOT NULL,
  number_car      VARCHAR(20)  NOT NULL,
  owner           VARCHAR(100) NOT NULL,
  whatsapp_number VARCHAR(20)  NOT NULL,
  description     TEXT NULL,
  status          ENUM('pending', 'in_progress', 'completed', 'cancelled')
                  NOT NULL DEFAULT 'pending',
  total_cost      INT UNSIGNED NOT NULL DEFAULT 0,
  created_by      INT UNSIGNED NOT NULL,
  closed_by       INT UNSIGNED NULL,
  created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  CONSTRAINT fk_repair_orders_created_by
    FOREIGN KEY (created_by) REFERENCES users(id)
    ON DELETE RESTRICT ON UPDATE CASCADE,

  CONSTRAINT fk_repair_orders_closed_by
    FOREIGN KEY (closed_by) REFERENCES users(id)
    ON DELETE SET NULL ON UPDATE CASCADE,

  INDEX idx_repair_orders_status (status),
  INDEX idx_repair_orders_created_by (created_by),
  INDEX idx_repair_orders_closed_by (closed_by)
) ENGINE=InnoDB;

-- ===========================================
-- 3. repair_items
-- ===========================================
CREATE TABLE IF NOT EXISTS repair_items (
  id               INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  repair_order_id  INT UNSIGNED NOT NULL,
  item             VARCHAR(200) NOT NULL,
  unit_price       INT UNSIGNED NOT NULL,
  created_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT fk_repair_items_order
    FOREIGN KEY (repair_order_id) REFERENCES repair_orders(id)
    ON DELETE CASCADE ON UPDATE CASCADE,

  INDEX idx_repair_items_order (repair_order_id)
) ENGINE=InnoDB;