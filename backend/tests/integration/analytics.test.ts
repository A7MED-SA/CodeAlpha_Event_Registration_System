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

describe('GET /api/v1/analytics/events/:id/dashboard', () => {
  it('returns dashboard with utilization for event owner', async () => {
    const org = await registerAs('ORGANIZER', 'dash1')

    const eventRes = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${org.token}`)
      .send({ title: 'Dash Test', date: futureDate, location: 'Loc', capacity: 100 })

    const res = await request(app)
      .get(`/api/v1/analytics/events/${eventRes.body.id}/dashboard`)
      .set('Authorization', `Bearer ${org.token}`)

    expect(res.status).toBe(200)
    expect(res.body.event_id).toBe(eventRes.body.id)
    expect(res.body.event_title).toBe('Dash Test')
    expect(res.body.summary.total_registrations).toBe(0)
    expect(res.body.summary.capacity).toBe(100)
    expect(res.body.summary.utilization_percentage).toBe(0)
    expect(res.body.summary.cancelled_registrations).toBe(0)
    expect(res.body.summary.current_active).toBe(0)
  })

  it('returns utilization with registrations', async () => {
    const org = await registerAs('ORGANIZER', 'dash2')
    const attendee = await registerAs('ATTENDEE', 'dash2att')

    const eventRes = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${org.token}`)
      .send({ title: 'Dash Util', date: futureDate, location: 'Loc', capacity: 10 })

    await request(app)
      .post(`/api/v1/events/${eventRes.body.id}/register`)
      .set('Authorization', `Bearer ${attendee.token}`)

    const res = await request(app)
      .get(`/api/v1/analytics/events/${eventRes.body.id}/dashboard`)
      .set('Authorization', `Bearer ${org.token}`)

    expect(res.status).toBe(200)
    expect(res.body.summary.total_registrations).toBe(1)
    expect(res.body.summary.utilization_percentage).toBe(10)
    expect(res.body.summary.current_active).toBe(1)
  })

  it('non-owner ORGANIZER gets 403', async () => {
    const org1 = await registerAs('ORGANIZER', 'dash403a')
    const org2 = await registerAs('ORGANIZER', 'dash403b')

    const eventRes = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${org1.token}`)
      .send({ title: 'Dash 403', date: futureDate, location: 'Loc', capacity: 10 })

    const res = await request(app)
      .get(`/api/v1/analytics/events/${eventRes.body.id}/dashboard`)
      .set('Authorization', `Bearer ${org2.token}`)

    expect(res.status).toBe(403)
  })

  it('ADMIN can access any event dashboard', async () => {
    const org = await registerAs('ORGANIZER', 'dashadmin')
    const admin = await registerAs('ADMIN', 'dashadmin')

    const eventRes = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${org.token}`)
      .send({ title: 'Dash Admin', date: futureDate, location: 'Loc', capacity: 10 })

    const res = await request(app)
      .get(`/api/v1/analytics/events/${eventRes.body.id}/dashboard`)
      .set('Authorization', `Bearer ${admin.token}`)

    expect(res.status).toBe(200)
  })

  it('ATTENDEE gets 403', async () => {
    const attendee = await registerAs('ATTENDEE', 'dash403att')

    const res = await request(app)
      .get('/api/v1/analytics/events/00000000-0000-0000-0000-000000000000/dashboard')
      .set('Authorization', `Bearer ${attendee.token}`)

    expect(res.status).toBe(403)
  })

  it('returns 404 for non-existent event', async () => {
    const org = await registerAs('ORGANIZER', 'dash404')

    const res = await request(app)
      .get('/api/v1/analytics/events/00000000-0000-0000-0000-000000000000/dashboard')
      .set('Authorization', `Bearer ${org.token}`)

    expect(res.status).toBe(404)
  })
})

describe('GET /api/v1/analytics/events/:id/trends', () => {
  it('returns daily trend data', async () => {
    const org = await registerAs('ORGANIZER', 'trend1')
    const attendee = await registerAs('ATTENDEE', 'trend1att')

    const eventRes = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${org.token}`)
      .send({ title: 'Trend', date: futureDate, location: 'Loc', capacity: 10 })

    await request(app)
      .post(`/api/v1/events/${eventRes.body.id}/register`)
      .set('Authorization', `Bearer ${attendee.token}`)

    const res = await request(app)
      .get(`/api/v1/analytics/events/${eventRes.body.id}/trends`)
      .set('Authorization', `Bearer ${org.token}`)

    expect(res.status).toBe(200)
    expect(res.body.event_id).toBe(eventRes.body.id)
    expect(res.body.period).toBe('daily')
    expect(Array.isArray(res.body.data)).toBe(true)
    expect(res.body.data.length).toBeGreaterThanOrEqual(1)
    expect(res.body.data[0].registrations).toBeGreaterThanOrEqual(1)
  })
})

describe('POST /api/v1/analytics/events/:id/export', () => {
  it('returns 202 and queues report generation for CSV', async () => {
    const org = await registerAs('ORGANIZER', 'export1')

    const eventRes = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${org.token}`)
      .send({ title: 'Export CSV', date: futureDate, location: 'Loc', capacity: 10 })

    const res = await request(app)
      .post(`/api/v1/analytics/events/${eventRes.body.id}/export`)
      .set('Authorization', `Bearer ${org.token}`)
      .send({ report_type: 'attendee_list', format: 'csv' })

    expect(res.status).toBe(202)
    expect(res.body.report_id).toBeDefined()
    expect(res.body.message).toContain('queued')
  })

  it('non-owner ORGANIZER gets 403 on export', async () => {
    const org1 = await registerAs('ORGANIZER', 'export403a')
    const org2 = await registerAs('ORGANIZER', 'export403b')

    const eventRes = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${org1.token}`)
      .send({ title: 'Export 403', date: futureDate, location: 'Loc', capacity: 10 })

    const res = await request(app)
      .post(`/api/v1/analytics/events/${eventRes.body.id}/export`)
      .set('Authorization', `Bearer ${org2.token}`)
      .send({ report_type: 'attendee_list', format: 'csv' })

    expect(res.status).toBe(403)
  })

  it('validates request body', async () => {
    const org = await registerAs('ORGANIZER', 'exportval')

    const eventRes = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${org.token}`)
      .send({ title: 'Export Val', date: futureDate, location: 'Loc', capacity: 10 })

    const res = await request(app)
      .post(`/api/v1/analytics/events/${eventRes.body.id}/export`)
      .set('Authorization', `Bearer ${org.token}`)
      .send({ report_type: 'invalid', format: 'csv' })

    expect(res.status).toBe(400)
  })
})

describe('GET /api/v1/analytics/reports/:id/download', () => {
  it('downloads CSV report file', async () => {
    const org = await registerAs('ORGANIZER', 'dlcsv')

    const eventRes = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${org.token}`)
      .send({ title: 'Download CSV', date: futureDate, location: 'Loc', capacity: 10 })

    const exportRes = await request(app)
      .post(`/api/v1/analytics/events/${eventRes.body.id}/export`)
      .set('Authorization', `Bearer ${org.token}`)
      .send({ report_type: 'attendee_list', format: 'csv' })

    let res = await request(app)
      .get(`/api/v1/analytics/reports/${exportRes.body.report_id}/download`)
      .set('Authorization', `Bearer ${org.token}`)

    for (let i = 0; i < 5 && res.status !== 200; i++) {
      await new Promise((r) => setTimeout(r, 200))
      res = await request(app)
        .get(`/api/v1/analytics/reports/${exportRes.body.report_id}/download`)
        .set('Authorization', `Bearer ${org.token}`)
    }

    expect(res.status).toBe(200)
    expect(res.headers['content-type']).toBe('text/csv')
    expect(res.text).toContain('Name,Email,Status,Registered At')
  })

  it('returns 404 for non-existent report', async () => {
    const org = await registerAs('ORGANIZER', 'dl404')

    const res = await request(app)
      .get('/api/v1/analytics/reports/00000000-0000-0000-0000-000000000000/download')
      .set('Authorization', `Bearer ${org.token}`)

    expect(res.status).toBe(404)
  })

  it('non-owner ORGANIZER gets 403 on download', async () => {
    const org1 = await registerAs('ORGANIZER', 'dldeny1')
    const org2 = await registerAs('ORGANIZER', 'dldeny2')

    const eventRes = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${org1.token}`)
      .send({ title: 'Download Deny', date: futureDate, location: 'Loc', capacity: 10 })

    const exportRes = await request(app)
      .post(`/api/v1/analytics/events/${eventRes.body.id}/export`)
      .set('Authorization', `Bearer ${org1.token}`)
      .send({ report_type: 'attendee_list', format: 'csv' })

    const res = await request(app)
      .get(`/api/v1/analytics/reports/${exportRes.body.report_id}/download`)
      .set('Authorization', `Bearer ${org2.token}`)

    expect(res.status).toBe(403)
  })
})

describe('GET /api/v1/analytics/admin/system', () => {
  it('ADMIN can access system stats', async () => {
    const admin = await registerAs('ADMIN', 'sysstats')

    const res = await request(app)
      .get('/api/v1/analytics/admin/system')
      .set('Authorization', `Bearer ${admin.token}`)

    expect(res.status).toBe(200)
    expect(res.body.total_users).toBeDefined()
    expect(res.body.total_events).toBeDefined()
    expect(res.body.total_registrations).toBeDefined()
  })

  it('ORGANIZER gets 403 on system stats', async () => {
    const org = await registerAs('ORGANIZER', 'sys403')

    const res = await request(app)
      .get('/api/v1/analytics/admin/system')
      .set('Authorization', `Bearer ${org.token}`)

    expect(res.status).toBe(403)
  })
})
