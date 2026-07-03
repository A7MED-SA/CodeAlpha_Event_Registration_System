# Spec 001 — Authentication & User Management

**Phase:** 1 (Foundation)
**Estimated:** 2 days
**Dependencies:** Spec 000

---

## Objective

Implement user registration, login, JWT token management, and profile endpoints. Covers the complete auth lifecycle with proper password hashing, token rotation, and role-based access control.

---

## Prisma Models

```prisma
model User {
  id           String   @id @default(uuid())
  email        String   @unique
  passwordHash String
  name         String
  role         Role     @default(ATTENDEE)
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt
}

enum Role {
  ATTENDEE
  ORGANIZER
  ADMIN
}
```

---

## API Endpoints

### POST /api/v1/auth/register

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePass123!",
  "name": "John Doe"
}
```

**Validation (Zod):**
- email: valid email format
- password: min 8 chars, 1 uppercase, 1 number
- name: min 2, max 100 chars

**Response 201:**
```json
{
  "user": { "id": "uuid", "email": "...", "name": "...", "role": "ATTENDEE" },
  "accessToken": "eyJ...",
  "refreshToken": "eyJ..."
}
```

**Logic:**
1. Check email uniqueness → 409 Conflict if exists
2. Hash password with bcrypt (12 rounds)
3. Create user via Prisma
4. Generate access + refresh tokens
5. Return user (no passwordHash) + tokens

---

### POST /api/v1/auth/login

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePass123!"
}
```

**Response 200:**
```json
{
  "user": { "id": "uuid", ... },
  "accessToken": "eyJ...",
  "refreshToken": "eyJ..."
}
```

**Logic:**
1. Find user by email → 401 if not found
2. Compare password with bcrypt → 401 if mismatch
3. Generate tokens
4. Return user + tokens

---

### POST /api/v1/auth/refresh

**Request Body:**
```json
{
  "refreshToken": "eyJ..."
}
```

**Response 200:**
```json
{
  "accessToken": "eyJ...",
  "refreshToken": "eyJ..."
}
```

**Logic:**
1. Verify refresh token signature + expiry
2. Extract userId, look up user
3. Issue new access + refresh token pair (token rotation)

---

### GET /api/v1/users/me

**Headers:** `Authorization: Bearer <accessToken>`

**Response 200:**
```json
{
  "id": "uuid",
  "email": "...",
  "name": "...",
  "role": "ATTENDEE",
  "createdAt": "..."
}
```

**Logic:**
1. authenticate middleware extracts user from JWT
2. Fetch full user from DB (exclude passwordHash)
3. Return profile

---

### PATCH /api/v1/users/me

**Request Body (all optional):**
```json
{
  "name": "New Name",
  "password": "NewPass123!"
}
```

**Response 200:** Updated user object

**Logic:**
1. authenticate middleware
2. If password provided, hash before storing
3. Update user in DB
4. Return updated profile

---

## Utils

### `utils/jwt.ts`

| Function | Description |
|----------|-------------|
| `generateAccessToken(user)` | Sign { userId, role } with JWT_SECRET, expires in JWT_EXPIRES_IN |
| `generateRefreshToken(user)` | Sign { userId } with JWT_REFRESH_SECRET, expires in JWT_REFRESH_EXPIRES_IN |
| `verifyAccessToken(token)` | Verify and decode → payload or throw |
| `verifyRefreshToken(token)` | Verify and decode → payload or throw |

### `utils/password.ts`

| Function | Description |
|----------|-------------|
| `hashPassword(plain)` | bcrypt.hash with 12 salt rounds |
| `comparePassword(plain, hash)` | bcrypt.compare |

---

## Middleware

### `middleware/authenticate.ts`

1. Extract token from `Authorization: Bearer <token>`
2. Call `verifyAccessToken(token)`
3. Attach decoded payload to `req.user`
4. On failure → 401 `{ error: { code: "UNAUTHORIZED", message: "..." } }`

### `middleware/authorize.ts`

```typescript
authorize(...roles: Role[]) => (req, res, next)
```

1. Check `req.user.role` is in allowed roles
2. On failure → 403 `{ error: { code: "FORBIDDEN", message: "Insufficient permissions" } }`

---

## Schemas

### `schemas/auth.schema.ts`

```typescript
export const registerSchema = z.object({
  body: z.object({
    email: z.string().email(),
    password: z.string().min(8).regex(/[A-Z]/).regex(/[0-9]/),
    name: z.string().min(2).max(100),
  }),
});

export const loginSchema = z.object({
  body: z.object({
    email: z.string().email(),
    password: z.string().min(1),
  }),
});

export const refreshSchema = z.object({
  body: z.object({
    refreshToken: z.string().min(1),
  }),
});

export const updateProfileSchema = z.object({
  body: z.object({
    name: z.string().min(2).max(100).optional(),
    password: z.string().min(8).regex(/[A-Z]/).regex(/[0-9]/).optional(),
  }),
});
```

---

## Files to Create

| File | Purpose |
|------|---------|
| `src/schemas/auth.schema.ts` | Zod schemas for auth |
| `src/utils/jwt.ts` | JWT sign/verify utilities |
| `src/utils/password.ts` | bcrypt hash/compare utilities |
| `src/middleware/authenticate.ts` | JWT verification middleware |
| `src/middleware/authorize.ts` | Role check middleware |
| `src/repositories/user.repository.ts` | Prisma user queries |
| `src/services/auth.service.ts` | Auth business logic |
| `src/services/user.service.ts` | Profile business logic |
| `src/controllers/auth.controller.ts` | Auth request handlers |
| `src/controllers/user.controller.ts` | Profile request handlers |
| `src/routes/auth.routes.ts` | Auth route definitions |
| `src/routes/user.routes.ts` | User route definitions |
| `src/types/index.ts` | Re-export Zod-inferred types |

---

## Acceptance Criteria

- [ ] POST /auth/register creates user and returns tokens
- [ ] POST /auth/register rejects duplicate email with 409
- [ ] POST /auth/register validates password strength
- [ ] POST /auth/login returns tokens for valid credentials
- [ ] POST /auth/login returns 401 for wrong password
- [ ] POST /auth/refresh issues new token pair
- [ ] GET /users/me returns profile with valid token
- [ ] GET /users/me returns 401 without token
- [ ] PATCH /users/me updates name and/or password
- [ ] authorize middleware blocks wrong roles
- [ ] All unit tests pass
- [ ] All integration tests pass
