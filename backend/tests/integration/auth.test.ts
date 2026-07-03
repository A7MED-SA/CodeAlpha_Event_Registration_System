import { describe, it, expect } from 'vitest'
import request from 'supertest'
import app from '../../src/app.js'
import { createUser } from '../helpers/factories.js'

const validPassword = 'StrongPass1'

describe('POST /api/v1/auth/register', () => {
  it('creates user and returns tokens', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ email: 'new@test.com', password: validPassword, name: 'New User' })

    expect(res.status).toBe(201)
    expect(res.body.user).toBeDefined()
    expect(res.body.user.email).toBe('new@test.com')
    expect(res.body.user.passwordHash).toBeUndefined()
    expect(res.body.accessToken).toBeDefined()
    expect(res.body.refreshToken).toBeDefined()
  })

  it('rejects duplicate email with 409', async () => {
    await createUser({ email: 'dup@test.com' })

    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ email: 'dup@test.com', password: validPassword, name: 'Dup' })

    expect(res.status).toBe(409)
    expect(res.body.error.code).toBe('CONFLICT')
  })

  it('validates password strength', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ email: 'weak@test.com', password: 'short', name: 'Weak' })

    expect(res.status).toBe(400)
    expect(res.body.error.code).toBe('VALIDATION_ERROR')
  })
})

describe('POST /api/v1/auth/login', () => {
  it('returns tokens for valid credentials', async () => {
    const user = await createUser({ email: 'login@test.com', password: validPassword })

    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'login@test.com', password: validPassword })

    expect(res.status).toBe(200)
    expect(res.body.user.id).toBe(user.id)
    expect(res.body.accessToken).toBeDefined()
    expect(res.body.refreshToken).toBeDefined()
  })

  it('returns 401 for wrong password', async () => {
    await createUser({ email: 'wrong@test.com', password: validPassword })

    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'wrong@test.com', password: 'WrongPass1' })

    expect(res.status).toBe(401)
  })
})

describe('POST /api/v1/auth/refresh', () => {
  it('issues new token pair', async () => {
    const registerRes = await request(app)
      .post('/api/v1/auth/register')
      .send({ email: 'refresh@test.com', password: validPassword, name: 'Refresh' })

    const res = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: registerRes.body.refreshToken })

    expect(res.status).toBe(200)
    expect(res.body.accessToken).toBeDefined()
    expect(res.body.refreshToken).toBeDefined()
  })
})

describe('GET /api/v1/users/me', () => {
  it('returns profile with valid token', async () => {
    const registerRes = await request(app)
      .post('/api/v1/auth/register')
      .send({ email: 'profile@test.com', password: validPassword, name: 'Profile' })

    const res = await request(app)
      .get('/api/v1/users/me')
      .set('Authorization', `Bearer ${registerRes.body.accessToken}`)

    expect(res.status).toBe(200)
    expect(res.body.email).toBe('profile@test.com')
    expect(res.body.passwordHash).toBeUndefined()
  })

  it('returns 401 without token', async () => {
    const res = await request(app).get('/api/v1/users/me')
    expect(res.status).toBe(401)
  })
})

describe('PATCH /api/v1/users/me', () => {
  it('updates name', async () => {
    const registerRes = await request(app)
      .post('/api/v1/auth/register')
      .send({ email: 'update@test.com', password: validPassword, name: 'Old Name' })

    const res = await request(app)
      .patch('/api/v1/users/me')
      .set('Authorization', `Bearer ${registerRes.body.accessToken}`)
      .send({ name: 'New Name' })

    expect(res.status).toBe(200)
    expect(res.body.name).toBe('New Name')
  })

  it('updates password', async () => {
    const registerRes = await request(app)
      .post('/api/v1/auth/register')
      .send({ email: 'passupdate@test.com', password: validPassword, name: 'Pass' })

    await request(app)
      .patch('/api/v1/users/me')
      .set('Authorization', `Bearer ${registerRes.body.accessToken}`)
      .send({ password: 'NewPass123' })

    const loginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'passupdate@test.com', password: 'NewPass123' })

    expect(loginRes.status).toBe(200)
  })
})
