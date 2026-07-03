import { describe, it, expect } from 'vitest'
import request from 'supertest'
import app from '../../src/app.js'

const validPassword = 'StrongPass1'

async function registerAs(role: 'ATTENDEE' | 'ORGANIZER' | 'ADMIN', suffix: string) {
  const res = await request(app)
    .post('/api/v1/auth/register')
    .send({
      email: `${role}-${suffix}@test.com`,
      password: validPassword,
      name: `${role} User`,
      role,
    })
  return { token: res.body.accessToken, userId: res.body.user.id }
}

describe('DELETE /api/v1/admin/email-templates/:id', () => {
  it('ADMIN can delete an email template', async () => {
    const admin = await registerAs('ADMIN', 'admindelete')

    const createRes = await request(app)
      .post('/api/v1/admin/email-templates')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ name: 'delete_test', subject: 'Delete {{x}}', body: 'Delete {{x}}', variables: ['x'] })

    const res = await request(app)
      .delete(`/api/v1/admin/email-templates/${createRes.body.id}`)
      .set('Authorization', `Bearer ${admin.token}`)

    expect(res.status).toBe(204)

    const getRes = await request(app)
      .get(`/api/v1/admin/email-templates/${createRes.body.id}`)
      .set('Authorization', `Bearer ${admin.token}`)

    expect(getRes.status).toBe(404)
  })

  it('non-ADMIN gets 403 on delete', async () => {
    const org = await registerAs('ORGANIZER', 'admindelete403')

    const res = await request(app)
      .delete('/api/v1/admin/email-templates/00000000-0000-0000-0000-000000000000')
      .set('Authorization', `Bearer ${org.token}`)

    expect(res.status).toBe(403)
  })

  it('returns 404 for non-existent template', async () => {
    const admin = await registerAs('ADMIN', 'admindelete404')

    const res = await request(app)
      .delete('/api/v1/admin/email-templates/00000000-0000-0000-0000-000000000000')
      .set('Authorization', `Bearer ${admin.token}`)

    expect(res.status).toBe(404)
  })
})

describe('Admin Email Template List Format', () => {
  it('returns templates as a bare array', async () => {
    const admin = await registerAs('ADMIN', 'adminlistfmt')

    const res = await request(app)
      .get('/api/v1/admin/email-templates')
      .set('Authorization', `Bearer ${admin.token}`)

    expect(res.status).toBe(200)
    expect(res.body).toBeDefined()
    expect(Array.isArray(res.body)).toBe(true)
  })
})


