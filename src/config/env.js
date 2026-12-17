import dotenv from 'dotenv';

// قيم .env تغلب أي متغير معرّف مسبقاً على الجهاز: هذا الجهاز يعرّف DB_* لمشروع آخر،
// وبدون override يحتفظ dotenv بها ويتصل المشروع بقاعدة غير قاعدته.
// على السيرفر لا يوجد ملف .env (مستثنى في .gitignore)، فتبقى متغيرات لوحة الاستضافة كما هي.
dotenv.config({ override: true, quiet: true });
