// فهارس قائمة الطلبات (إضافة فقط، لا تحذف بيانات). قيست على 50,000 طلب:
// - القائمة مرتّبة بالتاريخ: 60 ← 1 مللي ثانية (كانت ترتّب كل الطلبات لتعيد 12).
//   الفهرس يحمل أعمدة البحث، فيبحث البحث فيه دون قراءة الجدول (البحث النادر لا يصير أبطأ).
// - فلتر الحالة: 16 ← 1 مللي ثانية. وفهرس الحالة القديم صار جزءاً منه فيُحذف.
// - إحصائيات الميكانيكي: 18 ← 6 مللي ثانية.
// SQL مشترك بين MySQL 8.4 وMariaDB 12.3.

export const name = '002-list-indexes';

export async function up(conn) {
  await conn.query(`
    ALTER TABLE repair_orders
      ADD KEY idx_repair_orders_created_search (created_at, id, repair_number, number_car, whatsapp_number, name_car, owner),
      ADD KEY idx_repair_orders_status_created (status, created_at, id),
      ADD KEY idx_repair_orders_creator_status (created_by, status),
      DROP KEY idx_repair_orders_status
  `);
}
