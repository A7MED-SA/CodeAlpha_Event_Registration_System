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

describe('Email Notification Hooks', () => {
  it('creates notification record on registration', async () => {
    const attendee = await registerAs('ATTENDEE', 'emailreg1')
    const org = await registerAs('ORGANIZER', 'emailreg1org')

    const eventRes = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${org.token}`)
      .send({ title: 'Email Reg', date: futureDate, location: 'Loc', capacity: 10 })

    await request(app)
      .post(`/api/v1/events/${eventRes.body.id}/register`)
      .set('Authorization', `Bearer ${attendee.token}`)

    const notifRes = await request(app)
      .get('/api/v1/notifications')
      .set('Authorization', `Bearer ${attendee.token}`)

    expect(notifRes.status).toBe(200)
    expect(notifRes.body.data.length).toBeGreaterThanOrEqual(1)
    expect(notifRes.body.data[0].subject).toContain('Registration Confirmed')
    expect(notifRes.body.data[0].status).toBe('QUEUED')
  })

  it('creates notification record on cancellation', async () => {
    const attendee = await registerAs('ATTENDEE', 'emailcancel1')
    const org = await registerAs('ORGANIZER', 'emailcancel1org')

    const eventRes = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${org.token}`)
      .send({ title: 'Email Cancel', date: futureDate, location: 'Loc', capacity: 10 })

    const regRes = await request(app)
      .post(`/api/v1/events/${eventRes.body.id}/register`)
      .set('Authorization', `Bearer ${attendee.token}`)

    await request(app)
      .post(`/api/v1/registrations/${regRes.body.id}/cancel`)
      .set('Authorization', `Bearer ${attendee.token}`)

    const notifRes = await request(app)
      .get('/api/v1/notifications')
      .set('Authorization', `Bearer ${attendee.token}`)

    expect(notifRes.status).toBe(200)
    const subjects = notifRes.body.data.map((n: any) => n.subject)
    expect(subjects.some((s: string) => s.includes('Registration Cancelled'))).toBe(true)
  })

  it('creates notification records on event update to confirmed attendees', async () => {
    const attendee = await registerAs('ATTENDEE', 'emailupdate1')
    const org = await registerAs('ORGANIZER', 'emailupdate1org')

    const eventRes = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${org.token}`)
      .send({ title: 'Email Update', date: futureDate, location: 'Loc', capacity: 10 })

    await request(app)
      .post(`/api/v1/events/${eventRes.body.id}/register`)
      .set('Authorization', `Bearer ${attendee.token}`)

    await request(app)
      .patch(`/api/v1/events/${eventRes.body.id}`)
      .set('Authorization', `Bearer ${org.token}`)
      .send({ title: 'Email Update Changed' })

    const notifRes = await request(app)
      .get('/api/v1/notifications')
      .set('Authorization', `Bearer ${attendee.token}`)

    expect(notifRes.status).toBe(200)
    const subjects = notifRes.body.data.map((n: any) => n.subject)
    expect(subjects.some((s: string) => s.includes('Event Updated'))).toBe(true)
  })
})

describe('GET /api/v1/notifications', () => {
  it('lists user notifications paginated', async () => {
    const attendee = await registerAs('ATTENDEE', 'notiflist')
    const org = await registerAs('ORGANIZER', 'notiflistorg')

    const eventRes = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${org.token}`)
      .send({ title: 'Notif List', date: futureDate, location: 'Loc', capacity: 10 })

    await request(app)
      .post(`/api/v1/events/${eventRes.body.id}/register`)
      .set('Authorization', `Bearer ${attendee.token}`)

    const res = await request(app)
      .get('/api/v1/notifications')
      .set('Authorization', `Bearer ${attendee.token}`)

    expect(res.status).toBe(200)
    expect(res.body.data).toBeDefined()
    expect(res.body.meta).toBeDefined()
    expect(res.body.data.length).toBeGreaterThanOrEqual(1)
  })

  it('filters by status', async () => {
    const attendee = await registerAs('ATTENDEE', 'notiffilter')
    const org = await registerAs('ORGANIZER', 'notiffilterorg')

    const eventRes = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${org.token}`)
      .send({ title: 'Notif Filter', date: futureDate, location: 'Loc', capacity: 10 })

    await request(app)
      .post(`/api/v1/events/${eventRes.body.id}/register`)
      .set('Authorization', `Bearer ${attendee.token}`)

    const res = await request(app)
      .get('/api/v1/notifications?status=QUEUED')
      .set('Authorization', `Bearer ${attendee.token}`)

    expect(res.status).toBe(200)
    expect(res.body.data.every((n: any) => n.status === 'QUEUED')).toBe(true)
  })

  it('returns 401 without token', async () => {
    const res = await request(app).get('/api/v1/notifications')
    expect(res.status).toBe(401)
  })
})

describe('GET /api/v1/notifications/:id', () => {
  it('returns notification details for owner', async () => {
    const attendee = await registerAs('ATTENDEE', 'notifdetail')
    const org = await registerAs('ORGANIZER', 'notifdetailorg')

    const eventRes = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${org.token}`)
      .send({ title: 'Notif Detail', date: futureDate, location: 'Loc', capacity: 10 })

    await request(app)
      .post(`/api/v1/events/${eventRes.body.id}/register`)
      .set('Authorization', `Bearer ${attendee.token}`)

    const listRes = await request(app)
      .get('/api/v1/notifications')
      .set('Authorization', `Bearer ${attendee.token}`)

    const notifId = listRes.body.data[0].id

    const res = await request(app)
      .get(`/api/v1/notifications/${notifId}`)
      .set('Authorization', `Bearer ${attendee.token}`)

    expect(res.status).toBe(200)
    expect(res.body.subject).toBeDefined()
    expect(res.body.body).toBeDefined()
  })

  it('returns 404 for non-existent notification', async () => {
    const { token } = await registerAs('ATTENDEE', 'notif404')
    const res = await request(app)
      .get('/api/v1/notifications/00000000-0000-0000-0000-000000000000')
      .set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(404)
  })

  it('non-owner gets 403', async () => {
    const owner = await registerAs('ATTENDEE', 'notifowner')
    const attacker = await registerAs('ATTENDEE', 'notifattacker')
    const org = await registerAs('ORGANIZER', 'notif403org')

    const eventRes = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${org.token}`)
      .send({ title: 'Notif 403', date: futureDate, location: 'Loc', capacity: 10 })

    await request(app)
      .post(`/api/v1/events/${eventRes.body.id}/register`)
      .set('Authorization', `Bearer ${owner.token}`)

    const listRes = await request(app)
      .get('/api/v1/notifications')
      .set('Authorization', `Bearer ${owner.token}`)

    const notifId = listRes.body.data[0].id

    const res = await request(app)
      .get(`/api/v1/notifications/${notifId}`)
      .set('Authorization', `Bearer ${attacker.token}`)

    expect(res.status).toBe(403)
  })
})

describe('Admin Email Templates', () => {
  it('ADMIN can create an email template', async () => {
    const admin = await registerAs('ADMIN', 'tmplcreate')

    const res = await request(app)
      .post('/api/v1/admin/email-templates')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        name: 'test_template',
        subject: 'Test {{var}}',
        body: 'Hello {{var}}',
        variables: ['var'],
      })

    expect(res.status).toBe(201)
    expect(res.body.name).toBe('test_template')
  })

  it('non-ADMIN cannot create email template (403)', async () => {
    const org = await registerAs('ORGANIZER', 'tmpl403')

    const res = await request(app)
      .post('/api/v1/admin/email-templates')
      .set('Authorization', `Bearer ${org.token}`)
      .send({
        name: 'should_fail',
        subject: 'Test',
        body: 'Test',
      })

    expect(res.status).toBe(403)
  })

  it('ADMIN can list email templates', async () => {
    const admin = await registerAs('ADMIN', 'tmpllist')

    await request(app)
      .post('/api/v1/admin/email-templates')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ name: 'list_test', subject: 'List {{x}}', body: 'List {{x}}', variables: ['x'] })

    const res = await request(app)
      .get('/api/v1/admin/email-templates')
      .set('Authorization', `Bearer ${admin.token}`)

    expect(res.status).toBe(200)
    expect(res.body).toBeDefined()
    expect(Array.isArray(res.body)).toBe(true)
  })

  it('ADMIN can update an email template', async () => {
    const admin = await registerAs('ADMIN', 'tmplupdate')

    const createRes = await request(app)
      .post('/api/v1/admin/email-templates')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ name: 'update_test', subject: 'Old {{x}}', body: 'Old {{x}}', variables: ['x'] })

    const res = await request(app)
      .patch(`/api/v1/admin/email-templates/${createRes.body.id}`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ subject: 'New {{x}}' })

    expect(res.status).toBe(200)
    expect(res.body.subject).toBe('New {{x}}')
  })

  it('ADMIN can get template by id', async () => {
    const admin = await registerAs('ADMIN', 'tmpldetail')

    const createRes = await request(app)
      .post('/api/v1/admin/email-templates')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ name: 'detail_test', subject: 'Detail', body: 'Detail body', variables: [] })

    const res = await request(app)
      .get(`/api/v1/admin/email-templates/${createRes.body.id}`)
      .set('Authorization', `Bearer ${admin.token}`)

    expect(res.status).toBe(200)
    expect(res.body.name).toBe('detail_test')
  })
})
