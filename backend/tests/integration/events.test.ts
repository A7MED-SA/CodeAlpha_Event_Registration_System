import { describe, it, expect } from 'vitest'
import request from 'supertest'
import app from '../../src/app.js'

const validPassword = 'StrongPass1'
const futureDate = new Date(Date.now() + 86400000 * 30).toISOString()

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

describe('GET /api/v1/events', () => {
  it('returns paginated list', async () => {
    const res = await request(app).get('/api/v1/events')
    expect(res.status).toBe(200)
    expect(res.body.data).toBeDefined()
    expect(res.body.meta).toBeDefined()
    expect(res.body.meta.page).toBe(1)
  })
})

describe('POST /api/v1/events', () => {
  it('ORGANIZER can create an event', async () => {
    const { token } = await registerAs('ORGANIZER', 'create')

    const res = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'New Event',
        date: futureDate,
        location: 'Test Location',
        capacity: 100,
      })

    expect(res.status).toBe(201)
    expect(res.body.title).toBe('New Event')
  })

  it('ATTENDEE cannot create events (403)', async () => {
    const { token } = await registerAs('ATTENDEE', 'create')

    const res = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Should Fail',
        date: futureDate,
        location: 'Somewhere',
        capacity: 50,
      })

    expect(res.status).toBe(403)
  })
})

describe('PATCH /api/v1/events/:id', () => {
  it('organizer can update own event', async () => {
    const { token } = await registerAs('ORGANIZER', 'update')

    const createRes = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Original', date: futureDate, location: 'Loc', capacity: 50 })

    const res = await request(app)
      .patch(`/api/v1/events/${createRes.body.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Updated Title' })

    expect(res.status).toBe(200)
    expect(res.body.title).toBe('Updated Title')
  })

  it('non-owner ORGANIZER gets 403', async () => {
    const org1 = await registerAs('ORGANIZER', 'owner')
    const org2 = await registerAs('ORGANIZER', 'nonowner')

    const createRes = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${org1.token}`)
      .send({ title: 'Private', date: futureDate, location: 'Loc', capacity: 50 })

    const res = await request(app)
      .patch(`/api/v1/events/${createRes.body.id}`)
      .set('Authorization', `Bearer ${org2.token}`)
      .send({ title: 'Hacked' })

    expect(res.status).toBe(403)
  })

  it('ADMIN can update any event', async () => {
    const org = await registerAs('ORGANIZER', 'adminupdateorg')
    const admin = await registerAs('ADMIN', 'adminupdate')

    const createRes = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${org.token}`)
      .send({ title: 'Admin Edit', date: futureDate, location: 'Loc', capacity: 50 })

    const res = await request(app)
      .patch(`/api/v1/events/${createRes.body.id}`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ title: 'Edited by Admin' })

    expect(res.status).toBe(200)
    expect(res.body.title).toBe('Edited by Admin')
  })
})

describe('DELETE /api/v1/events/:id', () => {
  it('organizer can delete own event', async () => {
    const { token } = await registerAs('ORGANIZER', 'delete')

    const createRes = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'To Delete', date: futureDate, location: 'Loc', capacity: 50 })

    const res = await request(app)
      .delete(`/api/v1/events/${createRes.body.id}`)
      .set('Authorization', `Bearer ${token}`)

    expect(res.status).toBe(204)
  })

  it('non-owner ORGANIZER gets 403 on delete', async () => {
    const owner = await registerAs('ORGANIZER', 'delowner')
    const attacker = await registerAs('ORGANIZER', 'delattacker')

    const createRes = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ title: 'Safe', date: futureDate, location: 'Loc', capacity: 50 })

    const res = await request(app)
      .delete(`/api/v1/events/${createRes.body.id}`)
      .set('Authorization', `Bearer ${attacker.token}`)

    expect(res.status).toBe(403)
  })
})

describe('GET /api/v1/events/:id/registrations', () => {
  it('returns registrations for event owner', async () => {
    const { token } = await registerAs('ORGANIZER', 'reglist')

    const createRes = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Reg View', date: futureDate, location: 'Loc', capacity: 50 })

    const res = await request(app)
      .get(`/api/v1/events/${createRes.body.id}/registrations`)
      .set('Authorization', `Bearer ${token}`)

    expect(res.status).toBe(200)
    expect(res.body.data).toBeDefined()
    expect(res.body.meta).toBeDefined()
  })
})

describe('GET /api/v1/events/:id', () => {
  it('returns event details with organizer', async () => {
    const { token } = await registerAs('ORGANIZER', 'detail')

    const createRes = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Detail View', date: futureDate, location: 'Loc', capacity: 50 })

    const res = await request(app).get(`/api/v1/events/${createRes.body.id}`)

    expect(res.status).toBe(200)
    expect(res.body.title).toBe('Detail View')
    expect(res.body.organizer).toBeDefined()
    expect(res.body.registrationsCount).toBeDefined()
  })

  it('returns 404 for non-existent event', async () => {
    const res = await request(app).get(
      '/api/v1/events/00000000-0000-0000-0000-000000000000'
    )
    expect(res.status).toBe(404)
  })
})
