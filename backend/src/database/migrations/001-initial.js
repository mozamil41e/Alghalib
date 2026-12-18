// المخطط الأول للإصدار 2: دوران فقط (admin, mechanic)، بلا أسعار، وترقيم بجدول تسلسل.
// SQL مشترك بين MySQL 8.4 وMariaDB 12.3.

const LEGACY_TABLES = ['users', 'repair_orders', 'repair_items'];

const TABLE_OPTIONS = 'ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci';

export const name = '001-initial';

export async function up(conn) {
  // جداول الإصدار الأول (بلا schema_migrations) لا تُحذف تلقائياً: يحذفها المالك بعد النسخ الاحتياطي
  const [existing] = await conn.query(
    'SELECT TABLE_NAME AS name FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE()'
  );
  const legacy = existing.map(r => r.name).filter(n => LEGACY_TABLES.includes(n));
  if (legacy.length > 0) {
    throw new Error(
      `Legacy tables found (${legacy.join(', ')}). Back them up, drop them, then start the server again.`
    );
  }

  await conn.query(`
    CREATE TABLE users (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT,
      name VARCHAR(100) NOT NULL,
      username VARCHAR(50) NOT NULL,
      password VARCHAR(255) NOT NULL,
      role ENUM('admin','mechanic') NOT NULL DEFAULT 'mechanic',
      is_active TINYINT(1) NOT NULL DEFAULT 1,
      token_version INT UNSIGNED NOT NULL DEFAULT 0,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      UNIQUE KEY uq_users_username (username),
      KEY idx_users_role_active (role, is_active)
    ) ${TABLE_OPTIONS}
  `);

  await conn.query(`
    CREATE TABLE repair_orders (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT,
      repair_number VARCHAR(20) NOT NULL,
      name_car VARCHAR(100) NOT NULL,
      number_car VARCHAR(20) NOT NULL,
      owner VARCHAR(100) NOT NULL,
      whatsapp_number VARCHAR(13) NOT NULL,
      description VARCHAR(500) NULL,
      status ENUM('pending','in_progress','completed','cancelled') NOT NULL DEFAULT 'pending',
      created_by INT UNSIGNED NOT NULL,
      closed_by INT UNSIGNED NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      UNIQUE KEY uq_repair_orders_number (repair_number),
      KEY idx_repair_orders_status (status),
      KEY idx_repair_orders_created_by (created_by, created_at),
      KEY idx_repair_orders_closed_by (closed_by),
      CONSTRAINT fk_repair_orders_created_by FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE RESTRICT,
      CONSTRAINT fk_repair_orders_closed_by FOREIGN KEY (closed_by) REFERENCES users (id) ON DELETE SET NULL
    ) ${TABLE_OPTIONS}
  `);

  await conn.query(`
    CREATE TABLE repair_items (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT,
      repair_order_id INT UNSIGNED NOT NULL,
      item VARCHAR(200) NOT NULL,
      description VARCHAR(500) NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      KEY idx_repair_items_order (repair_order_id),
      CONSTRAINT fk_repair_items_order FOREIGN KEY (repair_order_id) REFERENCES repair_orders (id) ON DELETE CASCADE
    ) ${TABLE_OPTIONS}
  `);

  // last_value كلمة محجوزة في MySQL 8، فالأعمدة period_year وlast_number
  await conn.query(`
    CREATE TABLE repair_number_sequences (
      period_year SMALLINT UNSIGNED NOT NULL,
      last_number INT UNSIGNED NOT NULL,
      PRIMARY KEY (period_year)
    ) ${TABLE_OPTIONS}
  `);

  await conn.query(`
    CREATE TABLE workshop_settings (
      id TINYINT UNSIGNED NOT NULL,
      name VARCHAR(100) NOT NULL,
      address VARCHAR(200) NULL,
      phone VARCHAR(30) NULL,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      CONSTRAINT chk_workshop_settings_single CHECK (id = 1)
    ) ${TABLE_OPTIONS}
  `);

  await conn.query("INSERT INTO workshop_settings (id, name) VALUES (1, 'الغالب')");
}
