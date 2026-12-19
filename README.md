# الغالب: إدارة ورشة الصيانة

نظام لإدارة طلبات الصيانة في الورشة. الأجزاء:

- **`backend/`:** واجهة برمجية (API) بـ Express وMySQL أو MariaDB.
- **`frontend/`:** تطبيق ويب بـ React للميكانيكي والمدير.
- **تطبيق الجوال (Flutter):** يُبنى على الـ API نفسه.

| الدور | ما يستطيع |
|---|---|
| **مدير** (`admin`) | يرى كل الطلبات ويديرها، ويدير الموظفين وإعدادات الورشة، ويقرأ توثيق الـ API |
| **ميكانيكي** (`mechanic`) | يرى طلباته وحدها: ينشئها، ويضيف البنود، ويغيّر حالتها |

قواعد العمل:

- لا يُكمَل طلب بلا بند واحد على الأقل.
- الطلب المكتمل أو الملغى نهائي للميكانيكي، والمدير وحده يعيد فتحه.
- لا أسعار في النظام.

لإضافة ميزة جديدة: [docs/ADDING_FEATURES.md](docs/ADDING_FEATURES.md).

## الهيكل

```
Alghalib/
├─ package.json        npm workspaces: backend و frontend
├─ backend/
│  ├─ src/             app.js, server.js, modules/, database/migrations/
│  ├─ tests/           Vitest + supertest على قاعدة *_test
│  └─ .env.example
├─ frontend/
│  ├─ src/             pages/, components/, context/, services/, i18n/
│  └─ tests/           Vitest + Testing Library
├─ .claude/skills/     قواعد المشروع: devops, nodejs-backend, mysql-database, react-frontend, ui-ux
└─ .github/workflows/  CI
```

## المتطلبات

- Node.js 22 أو أحدث.
- MySQL 8 أو MariaDB 10.6 أو أحدث، فيها:
  - قاعدة للتطوير؛
  - وقاعدة للاختبار ينتهي اسمها بـ `_test`.

## التشغيل محلياً

1. **التثبيت** من جذر المستودع:
   ```bash
   npm install
   ```
2. **قاعدة البيانات:** أنشئ القاعدتين ومستخدماً له صلاحيات عليهما:
   ```sql
   CREATE DATABASE alghalib_dev CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   CREATE DATABASE alghalib_test CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   CREATE USER 'alghalib_user'@'localhost' IDENTIFIED BY '...';
   GRANT ALL ON alghalib_dev.* TO 'alghalib_user'@'localhost';
   GRANT ALL ON alghalib_test.* TO 'alghalib_user'@'localhost';
   ```
3. **المتغيرات:** انسخ `backend/.env.example` إلى `backend/.env` واملأ القيم.
   - `JWT_SECRET` لا يقل عن 32 حرفاً، والخادم يرفض البدء بدونه.
   - للاختبارات: `backend/.env.test` بالمتغيرات نفسها، و`DB_NAME=alghalib_test`.
4. **أول مدير:** اختر طريقة واحدة:
   - `npm run create-admin -w backend -- --name "مدير الورشة" --username admin`، وتُطلب كلمة المرور دون أن تظهر؛
   - أو `ADMIN_NAME` و`ADMIN_USERNAME` و`ADMIN_PASSWORD` في `.env`، فيُنشأ المدير عند أول تشغيل إن كان جدول المستخدمين فارغاً. احذف `ADMIN_PASSWORD` بعدها.
5. **التشغيل** في نافذتين:
   ```bash
   npm run dev          # الـ API على PORT من backend/.env
   npm run dev:web      # الواجهة على http://localhost:5173
   ```
   - Vite يمرّر طلبات `/api` إلى الخادم.
   - الترحيلات (migrations) تعمل تلقائياً عند بدء الخادم.

## الاختبار والفحص

```bash
npm test             # اختبارات الـ backend (على alghalib_test) والواجهة
npm run lint         # oxlint
npm run build        # بناء الواجهة إلى frontend/dist
```

اختبارات الـ backend تحذف جداول قاعدة الاختبار وتعيد إنشاءها. الإعداد يرفض أي قاعدة لا ينتهي اسمها بـ `_test`.

CI يشغّل على كل push وpull request:
- اختبارات الـ backend على Node 22 و24، مع MySQL 8.4 وMariaDB؛
- اختبارات الواجهة وبناءها.

## الـ API

- **المسار الأساسي:** `/api/v1`.
- **فحص الخادم:** `GET /api/v1/health`.
- **المصادقة:** JWT في الترويسة `Authorization: Bearer <token>`، وصلاحيته 7 أيام افتراضياً. تغيير كلمة المرور أو تعطيل الحساب يُسقط الجلسات القديمة.
- **اللغة:** ترويسة `Accept-Language: ar` (الافتراضي) أو `en`. كل خطأ يحمل `code` ثابتاً بالإنجليزية للتطبيق، و`message` باللغة المطلوبة للعرض.

**التوثيق الكامل** للمدير فقط، بعد تسجيل الدخول:
- صفحة **توثيق الـ API** في الواجهة (`/docs`): المسارات والحقول والأمثلة ورموز الأخطاء ودليل مطوّر الجوال؛
- زر لتنزيل مجموعة Postman.

## النشر (Hostinger)

- التطبيق نفسه يقدّم الـ API تحت `/api/v1` والواجهة المبنية من `frontend/dist`، برابط واحد.
- كل push إلى `master` يُنشر تلقائياً.

| الإعداد في hPanel | القيمة |
|---|---|
| أمر البناء | لا شيء: إعداد Express في hPanel لا يعرض أمر بناء، فـ `postinstall` يبني الواجهة بعد `npm install` |
| أمر التشغيل | `npm start` |
| المتغيرات | `NODE_ENV=production`، و`DB_*`، و`JWT_SECRET`، و`TRUST_PROXY` |

`CORS_ORIGINS` فارغ في الإنتاج، لأن الواجهة من الأصل نفسه.

قبل أي ترحيل يغيّر جداول موجودة: صدّر نسخة احتياطية من phpMyAdmin.
