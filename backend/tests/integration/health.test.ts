import { describe, it, expect } from 'vitest'
import request from 'supertest'
import app from '../../src/app.js'

describe('GET /health', () => {
  it('returns ok status', async () => {
    const res = await request(app).get('/health')
    expect(res.status).toBe(200)
    expect(res.body.status).toBe('ok')
    expect(res.body.timestamp).toBeDefined()
  })
})

describe('GET /api/v1/ping', () => {
  it('returns pong', async () => {
    const res = await request(app).get('/api/v1/ping')
    expect(res.status).toBe(200)
    expect(res.body.message).toBe('pong')
  })
})
