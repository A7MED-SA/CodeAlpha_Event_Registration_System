import * as analyticsRepo from '../repositories/analytics.repository.js'
import { findEventByIdRaw } from '../repositories/event.repository.js'
import { NotFoundError, ForbiddenError } from '../utils/errors.js'
import { reportQueue } from '../config/queue.js'
import path from 'path'
import fs from 'fs/promises'

const REPORTS_DIR = path.resolve('reports')

export async function getDashboard(eventId: string, userId: string, role: string) {
  const event = await findEventByIdRaw(eventId)
  if (!event) throw new NotFoundError('Event')
  if (role !== 'ADMIN' && event.organizerId !== userId) throw new ForbiddenError('You do not own this event')

  const [confirmed, cancelled] = await analyticsRepo.getRegistrationStats(eventId)
  const capacity = event.capacity
  const utilization = capacity > 0 ? (confirmed / capacity) * 100 : 0

  return {
    event_id: eventId,
    event_title: event.title,
    summary: {
      total_registrations: confirmed + cancelled,
      capacity,
      utilization_percentage: Math.round(utilization * 10) / 10,
      cancelled_registrations: cancelled,
      current_active: confirmed,
    },
    demographics: {},
    last_updated: new Date().toISOString(),
  }
}

export async function getTrends(
  eventId: string,
  userId: string,
  role: string,
  params: { period?: string; from?: string; to?: string }
) {
  const event = await findEventByIdRaw(eventId)
  if (!event) throw new NotFoundError('Event')
  if (role !== 'ADMIN' && event.organizerId !== userId) throw new ForbiddenError('You do not own this event')

  const to = params.to ? new Date(params.to) : new Date()
  const from = params.from ? new Date(params.from) : new Date(to.getTime() - 30 * 24 * 60 * 60 * 1000)

  const registrations = await analyticsRepo.getRegistrationTrends(eventId, from, to)

  const grouped = new Map<string, { registrations: number; cancellations: number }>()

  for (const reg of registrations) {
    let key: string
    if (params.period === 'weekly') {
      const d = new Date(reg.createdAt)
      const day = d.getDay()
      const diff = d.getDate() - day + (day === 0 ? -6 : 1)
      const monday = new Date(d.setDate(diff))
      key = monday.toISOString().split('T')[0]
    } else {
      key = reg.createdAt.toISOString().split('T')[0]
    }

    if (!grouped.has(key)) {
      grouped.set(key, { registrations: 0, cancellations: 0 })
    }
    const entry = grouped.get(key)!
    if (reg.status === 'CONFIRMED') {
      entry.registrations++
    } else {
      entry.cancellations++
    }
  }

  const data = Array.from(grouped.entries())
    .map(([date, counts]) => ({ date, ...counts }))
    .sort((a, b) => a.date.localeCompare(b.date))

  return {
    event_id: eventId,
    period: params.period || 'daily',
    data,
  }
}

export async function exportReport(
  eventId: string,
  userId: string,
  role: string,
  body: { report_type: 'attendee_list' | 'summary'; format: 'csv' | 'pdf'; filters?: { status?: string; registered_after?: string } }
) {
  const event = await findEventByIdRaw(eventId)
  if (!event) throw new NotFoundError('Event')
  if (role !== 'ADMIN' && event.organizerId !== userId) throw new ForbiddenError('You do not own this event')

  const report = await analyticsRepo.createReport({
    reportType: body.report_type,
    format: body.format,
    eventId,
    generatedById: userId,
  })

  await reportQueue.add({
    reportId: report.id,
    eventId,
    reportType: body.report_type,
    format: body.format,
    filters: body.filters ?? {},
  })

  return {
    message: 'Report generation queued',
    report_id: report.id,
    estimated_time_seconds: 15,
  }
}

export async function downloadReport(reportId: string, userId: string, role: string) {
  const report = await analyticsRepo.findReportById(reportId)
  if (!report) throw new NotFoundError('Report')
  if (role !== 'ADMIN' && report.generatedById !== userId) throw new ForbiddenError()

  if (!report.fileUrl) {
    const err: any = new Error('Report not ready')
    err.statusCode = 409
    err.code = 'REPORT_NOT_READY'
    throw err
  }

  return report
}

export async function getSystemStats(userId: string, role: string) {
  if (role !== 'ADMIN') throw new ForbiddenError()

  const [totalUsers, totalEvents, totalRegistrations, notificationStats, allRegistrations, topEvents] =
    await Promise.all([
      analyticsRepo.countTotalUsers(),
      analyticsRepo.countTotalEvents(),
      analyticsRepo.countTotalRegistrations(),
      analyticsRepo.getNotificationStats(),
      analyticsRepo.getMonthlyRegistrations(),
      analyticsRepo.getTopEvents(5),
    ])

  const totalSent = notificationStats.find((n) => n.status === 'SENT')?._count ?? 0
  const totalFailed = notificationStats.find((n) => n.status === 'FAILED')?._count ?? 0
  const totalDeliveryAttempts = totalSent + totalFailed
  const emailDeliveryRate = totalDeliveryAttempts > 0 ? (totalSent / totalDeliveryAttempts) * 100 : 100

  const monthlyMap = new Map<string, number>()
  for (const reg of allRegistrations) {
    const month = reg.createdAt.toISOString().slice(0, 7)
    monthlyMap.set(month, (monthlyMap.get(month) ?? 0) + 1)
  }
  const registrationsTrend = Array.from(monthlyMap.entries())
    .map(([month, count]) => ({ month, count }))
    .sort((a, b) => a.month.localeCompare(b.month))

  return {
    total_users: totalUsers,
    total_events: totalEvents,
    total_registrations: totalRegistrations,
    email_delivery_rate: Math.round(emailDeliveryRate * 10) / 10,
    registrations_trend: registrationsTrend,
    email_stats: {
      total_sent: totalSent,
      total_failed: totalFailed,
      delivery_rate: Math.round(emailDeliveryRate * 10) / 10,
    },
    top_events: topEvents.map((e) => ({
      title: e.title,
      registrations: e._count.registrations,
      capacity: e.capacity,
    })),
    last_updated: new Date().toISOString(),
  }
}

export function generateCsv(registrations: Array<{ user: { name: string; email: string }; status: string; createdAt: Date }>): string {
  const headers = 'Name,Email,Status,Registered At'
  const rows = registrations.map(
    (r) => `"${r.user.name}","${r.user.email}","${r.status}","${r.createdAt.toISOString()}"`
  )
  return [headers, ...rows].join('\n')
}
