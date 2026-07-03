# نظام إدارة أدوار المستخدمين - الواجهة الأمامية

## نظرة عامة

صفحة إدارة المستخدمين (`/admin/users`) تتيح للمشرفين (ADMIN) عرض جميع المستخدمين وتغيير صلاحياتهم.

## المسارات

| الرابط | الصفحة | الوصف |
|--------|--------|-------|
| `/admin/users` | UsersPage | قائمة بجميع المستخدمين مع إمكانية التصفية وتغيير الأدوار |

## المكونات المضافة

### 1. API Module (`src/api/users.ts`)

```typescript
getUsers(params?: { page?: number; limit?: number; role?: string })
// GET /api/v1/admin/users
// يعيد { data: User[], meta: { page, limit, total, totalPages } }

updateUserRole(id: string, role: string)
// PATCH /api/v1/admin/users/:id/role
// Body: { role: "ATTENDEE" | "ORGANIZER" | "ADMIN" }
// يعيد User object محدث
```

### 2. React Query Hooks (`src/hooks/useUsers.ts`)

- `useUsers(params)` - useQuery مع مفتاح `['admin', 'users', params]`
- `useUpdateUserRole()` - useMutation مع invalidation تلقائي لكاش المستخدمين بعد نجاح التحديث

### 3. UsersPage (`src/pages/admin/UsersPage.tsx`)

المكونات:
- **جدول المستخدمين**: يعرض الاسم، الإيميل، الدور، تاريخ التسجيل
- **شريط تصفية بالأدوار**: dropdown لاختيار ATTENDEE / ORGANIZER / ADMIN
- **زر Change Role**: يفتح modal لتغيير دور المستخدم
- **Pagination**: تصفح بين الصفحات
- **Modal تغيير الدور**: dropdown لاختيار الدور الجديد + زر Save
- **منع تغيير النفس**: المستخدم الحالي يظهر له "current user" بدلاً من زر التعديل

### 4. إضافة المسار (`src/routes/index.tsx`)

```tsx
<Route element={<ProtectedRoute roles={['ADMIN']} />}>
  {/* ... */}
  <Route path="/admin/users" element={LazyPage(UsersPage)} />
</Route>
```

### 5. إضافة رابط التنقل (`Header.tsx`)

رابط "Users" يظهر في قائمة ADMIN dropdown تحت "System Overview" وفوق "Email Templates".

## تدفق العمل

1. المشرف يدخل إلى `/admin/users`
2. يتم جلب المستخدمين مع pagination (20 لكل صفحة)
3. يمكن تصفية المستخدمين حسب الدور عبر dropdown
4. الضغط على "Change Role" يفتح modal
5. اختيار الدور الجديد والضغط على "Save"
6. يتم تحديث الكاش وعرض الدور الجديد فوراً

## ملاحظات

- يستخدم `placeholderData` للحفاظ على البيانات أثناء التنقل بين الصفحات
- `Badge` مع ألوان مختلفة لكل دور: ATTENDEE (أزرق)، ORGANIZER (أخضر)، ADMIN (برتقالي)
- الخطأ يعرض رسالة من API مباشرة للمستخدم
- التوثيق الكامل للـ API الخلفي موجود في `backend/docs/role-promotion.md`
