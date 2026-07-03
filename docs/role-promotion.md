# نظام ترقية الأدوار (Role Promotion System)

## نظرة عامة

نظام إدارة أدوار المستخدمين يتيح رفع صلاحيات المستخدم العادي (ATTENDEE) إلى منظم (ORGANIZER) أو مشرف (ADMIN). يعتمد النظام على مبدأ أن المشرف (ADMIN) فقط هو المخول بتغيير أدوار المستخدمين.

## الأدوار المتاحة

| الدور | الصلاحيات |
|-------|-----------|
| `ATTENDEE` | تسجيل في الفعاليات، عرض الإشعارات |
| `ORGANIZER` | إنشاء/تعديل/حذف الفعاليات، لوحة التحكم، تصدير التقارير |
| `ADMIN` | جميع صلاحيات ORGANIZER + إدارة المستخدمين، القوالب، إحصائيات النظام |

## هيكل API

### 1. ترقية دور مستخدم (Admin Only)

```
PATCH /api/v1/admin/users/:id/role
Authorization: Bearer <admin_token>
Content-Type: application/json

{
  "role": "ORGANIZER" // أو "ADMIN" أو "ATTENDEE"
}
```

**الاستجابة (200 OK):**
```json
{
  "id": "uuid",
  "email": "user@example.com",
  "name": "User Name",
  "role": "ORGANIZER",
  "createdAt": "2026-07-03T00:00:00.000Z",
  "updatedAt": "2026-07-03T00:00:00.000Z"
}
```

**التحقق من الصحة:**
- `role` يجب أن تكون إحدى القيم: `ATTENDEE`, `ORGANIZER`, `ADMIN`
- لا يمكن للمشرف تغيير دوره بنفسه (حماية)
- لا يمكن تغيير الدور إلى نفس القيمة الحالية

### 2. عرض جميع المستخدمين (Admin Only)

```
GET /api/v1/admin/users?page=1&limit=20&role=ORGANIZER
Authorization: Bearer <admin_token>
```

**الاستجابة (200 OK):**
```json
{
  "data": [
    {
      "id": "uuid",
      "email": "user@example.com",
      "name": "User Name",
      "role": "ORGANIZER",
      "createdAt": "...",
      "updatedAt": "..."
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 5,
    "totalPages": 1
  }
}
```

## طبقات التطبيق (Layers)

### Repository (`user.repository.ts`)
- `updateUserRole(id, role)` — تحديث دور المستخدم في قاعدة البيانات
- `listUsers({ skip, take, role })` — جلب المستخدمين مع ترشيح حسب الدور
- `countUsers(role)` — عدد المستخدمين (مع ترشيح اختياري)

### Service (`user.service.ts`)
- `promoteUserRole(targetUserId, newRole, actorId)` — منطق الترقية مع التحقق:
  - يمنع المستخدم من تغيير دوره بنفسه
  - يتحقق من وجود المستخدم المستهدف
  - يتحقق من أن الدور الجديد مختلف عن الحالي
- `listAllUsers(query)` — جلب المستخدمين مع pagination

### Controller (`user.controller.ts`)
- `updateRole` — معالجة طلب PATCH
- `listAll` — معالجة طلب GET

### Routes (`admin.routes.ts`)
- المعرفات تحت مسار `/api/v1/admin/users/*` مع middleware `authenticate` + `authorize('ADMIN')`

## نماذج التصميم المختارة

### لماذا إدارة المشرف فقط؟

1. **البساطة**: لا حاجة لنظام موافقات معقد (request/approve)
2. **الأمان**: المشرف لديه صلاحية كاملة ويتحكم فيمن يحصل على صلاحيات أعلى
3. **ملاءمة للمشروع**: نظام تسجيل فعاليات لا يحتاج سير عمل موافقات متقدم

### بديل مقترح (للتوسع المستقبلي)

لو احتجتم نظام طلب ترقية (self-service request):

```
POST /api/v1/users/me/request-organizer
```
هذا يتطلب إضافة موديل `PromotionRequest` في Prisma (pending → approved/rejected) ونظام إشعارات للمشرفين. لم يُطبق حاليًا للحفاظ على البساطة.

## اختبار النهاية

```
# تسجيل دخول كمشرف
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@example.com", "password": "Admin123!"}'

# ترقية مستخدم إلى ORGANIZER
curl -X PATCH http://localhost:3000/api/v1/admin/users/<user-id>/role \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"role": "ORGANIZER"}'

# عرض جميع المنظمين
curl http://localhost:3000/api/v1/admin/users?role=ORGANIZER \
  -H "Authorization: Bearer <token>"
```
