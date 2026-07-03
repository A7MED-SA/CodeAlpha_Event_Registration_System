import { describe, it, expect } from 'vitest'
import request from 'supertest'
import app from '../../src/app.js'
import { createUser, createEvent, createRegistration } from '../helpers/factories.js'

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

describe('POST /api/v1/events/:id/register', () => {
  it('registers authenticated user for event', async () => {
    const { token } = await registerAs('ATTENDEE', 'reg')

    const eventRes = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Reg Test', date: futureDate, location: 'Loc', capacity: 10 })
    const eventId = eventRes.body.id

    await request(app)
      .patch('/api/v1/users/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Attendee User' })

    const org = await registerAs('ORGANIZER', 'regorg')

    const createRes = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${org.token}`)
      .send({ title: 'Register Event', date: futureDate, location: 'Loc', capacity: 10 })

    const res = await request(app)
      .post(`/api/v1/events/${createRes.body.id}/register`)
      .set('Authorization', `Bearer ${token}`)

    expect(res.status).toBe(201)
    expect(res.body.status).toBe('CONFIRMED')
    expect(res.body.eventId).toBe(createRes.body.id)
  })

  it('returns 409 for duplicate registration', async () => {
    const attendee = await registerAs('ATTENDEE', 'dup')
    const org = await registerAs('ORGANIZER', 'dupreg')

    const createRes = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${org.token}`)
      .send({ title: 'Dup Event', date: futureDate, location: 'Loc', capacity: 10 })

    await request(app)
      .post(`/api/v1/events/${createRes.body.id}/register`)
      .set('Authorization', `Bearer ${attendee.token}`)

    const res = await request(app)
      .post(`/api/v1/events/${createRes.body.id}/register`)
      .set('Authorization', `Bearer ${attendee.token}`)

    expect(res.status).toBe(409)
    expect(res.body.error.code).toBe('CONFLICT')
  })

  it('returns 409 when event is full', async () => {
    const org = await registerAs('ORGANIZER', 'full')

    const createRes = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${org.token}`)
      .send({ title: 'Full Event', date: futureDate, location: 'Loc', capacity: 1 })

    const user1 = await registerAs('ATTENDEE', 'full1')
    await request(app)
      .post(`/api/v1/events/${createRes.body.id}/register`)
      .set('Authorization', `Bearer ${user1.token}`)

    const user2 = await registerAs('ATTENDEE', 'full2')
    const res = await request(app)
      .post(`/api/v1/events/${createRes.body.id}/register`)
      .set('Authorization', `Bearer ${user2.token}`)

    expect(res.status).toBe(409)
    expect(res.body.error.code).toBe('CONFLICT')
  })

  it('returns 404 for non-existent event', async () => {
    const { token } = await registerAs('ATTENDEE', '404')

    const res = await request(app)
      .post('/api/v1/events/00000000-0000-0000-0000-000000000000/register')
      .set('Authorization', `Bearer ${token}`)

    expect(res.status).toBe(404)
  })

  it('returns 401 without token', async () => {
    const res = await request(app)
      .post('/api/v1/events/00000000-0000-0000-0000-000000000000/register')

    expect(res.status).toBe(401)
  })
})

describe('GET /api/v1/registrations', () => {
  it('lists user registrations paginated', async () => {
    const attendee = await registerAs('ATTENDEE', 'list')
    const org = await registerAs('ORGANIZER', 'listorg')

    const eventRes = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${org.token}`)
      .send({ title: 'List Event', date: futureDate, location: 'Loc', capacity: 10 })

    await request(app)
      .post(`/api/v1/events/${eventRes.body.id}/register`)
      .set('Authorization', `Bearer ${attendee.token}`)

    const res = await request(app)
      .get('/api/v1/registrations')
      .set('Authorization', `Bearer ${attendee.token}`)

    expect(res.status).toBe(200)
    expect(res.body.data).toBeDefined()
    expect(res.body.meta).toBeDefined()
    expect(res.body.data.length).toBeGreaterThanOrEqual(1)
    expect(res.body.data[0].event).toBeDefined()
  })

  it('filters by status', async () => {
    const attendee = await registerAs('ATTENDEE', 'filter')
    const org = await registerAs('ORGANIZER', 'filterorg')

    const eventRes = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${org.token}`)
      .send({ title: 'Filter Event', date: futureDate, location: 'Loc', capacity: 10 })

    await request(app)
      .post(`/api/v1/events/${eventRes.body.id}/register`)
      .set('Authorization', `Bearer ${attendee.token}`)

    const res = await request(app)
      .get('/api/v1/registrations?status=CONFIRMED')
      .set('Authorization', `Bearer ${attendee.token}`)

    expect(res.status).toBe(200)
    expect(res.body.data.every((r: any) => r.status === 'CONFIRMED')).toBe(true)
  })
})

describe('GET /api/v1/registrations/:id', () => {
  it('returns registration details for owner', async () => {
    const attendee = await registerAs('ATTENDEE', 'detail')
    const org = await registerAs('ORGANIZER', 'detailorg')

    const eventRes = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${org.token}`)
      .send({ title: 'Detail Event', date: futureDate, location: 'Loc', capacity: 10 })

    const regRes = await request(app)
      .post(`/api/v1/events/${eventRes.body.id}/register`)
      .set('Authorization', `Bearer ${attendee.token}`)

    const res = await request(app)
      .get(`/api/v1/registrations/${regRes.body.id}`)
      .set('Authorization', `Bearer ${attendee.token}`)

    expect(res.status).toBe(200)
    expect(res.body.user).toBeDefined()
    expect(res.body.event).toBeDefined()
  })

  it('returns 404 for non-existent registration', async () => {
    const { token } = await registerAs('ATTENDEE', 'detail404')

    const res = await request(app)
      .get('/api/v1/registrations/00000000-0000-0000-0000-000000000000')
      .set('Authorization', `Bearer ${token}`)

    expect(res.status).toBe(404)
  })
})

describe('POST /api/v1/registrations/:id/cancel', () => {
  it('owner can cancel their registration', async () => {
    const attendee = await registerAs('ATTENDEE', 'cancel')
    const org = await registerAs('ORGANIZER', 'cancelorg')

    const eventRes = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${org.token}`)
      .send({ title: 'Cancel Event', date: futureDate, location: 'Loc', capacity: 10 })

    const regRes = await request(app)
      .post(`/api/v1/events/${eventRes.body.id}/register`)
      .set('Authorization', `Bearer ${attendee.token}`)

    const res = await request(app)
      .post(`/api/v1/registrations/${regRes.body.id}/cancel`)
      .set('Authorization', `Bearer ${attendee.token}`)

    expect(res.status).toBe(200)
    expect(res.body.status).toBe('CANCELLED')
  })

  it('returns 409 for already cancelled registration', async () => {
    const attendee = await registerAs('ATTENDEE', 'alreadydone')
    const org = await registerAs('ORGANIZER', 'alreadydoneorg')

    const eventRes = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${org.token}`)
      .send({ title: 'Already Cancelled', date: futureDate, location: 'Loc', capacity: 10 })

    const regRes = await request(app)
      .post(`/api/v1/events/${eventRes.body.id}/register`)
      .set('Authorization', `Bearer ${attendee.token}`)

    await request(app)
      .post(`/api/v1/registrations/${regRes.body.id}/cancel`)
      .set('Authorization', `Bearer ${attendee.token}`)

    const res = await request(app)
      .post(`/api/v1/registrations/${regRes.body.id}/cancel`)
      .set('Authorization', `Bearer ${attendee.token}`)

    expect(res.status).toBe(409)
    expect(res.body.error.code).toBe('CONFLICT')
  })

  it('non-owner cannot cancel (403)', async () => {
    const owner = await registerAs('ATTENDEE', 'cancelowner')
    const attacker = await registerAs('ATTENDEE', 'cancelattacker')
    const org = await registerAs('ORGANIZER', 'cancel403org')

    const eventRes = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${org.token}`)
      .send({ title: 'Cancel 403', date: futureDate, location: 'Loc', capacity: 10 })

    const regRes = await request(app)
      .post(`/api/v1/events/${eventRes.body.id}/register`)
      .set('Authorization', `Bearer ${owner.token}`)

    const res = await request(app)
      .post(`/api/v1/registrations/${regRes.body.id}/cancel`)
      .set('Authorization', `Bearer ${attacker.token}`)

    expect(res.status).toBe(403)
  })
})
