import { reportQueue } from '../config/queue.js'
import * as analyticsRepo from '../repositories/analytics.repository.js'
import { generateCsv } from '../services/analytics.service.js'
import { generateAttendeeListPdf, generateSummaryPdf } from '../utils/pdf.js'
import { findEventByIdRaw } from '../repositories/event.repository.js'
import fs from 'fs/promises'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const REPORTS_DIR = path.resolve(__dirname, '../../reports')

interface ReportJobData {
  reportId: string
  eventId: string
  reportType: 'attendee_list' | 'summary'
  format: 'csv' | 'pdf'
  filters: Record<string, string>
}

export function startReportWorker() {
  reportQueue.process(async (job: { data: Record<string, unknown> }) => {
    const data = job.data as unknown as ReportJobData

    try {
      await fs.mkdir(REPORTS_DIR, { recursive: true })

      const registrations = await analyticsRepo.getAttendeeList(data.eventId, data.filters.status as string)
      const event = await findEventByIdRaw(data.eventId)

      let fileBuffer: Buffer
      const attendees = registrations.map((r) => ({
        name: r.user.name,
        email: r.user.email,
        status: r.status,
        registeredAt: r.createdAt.toISOString(),
      }))

      if (data.format === 'csv') {
        const csv = generateCsv(
          registrations.map((r) => ({
            user: { name: r.user.name, email: r.user.email },
            status: r.status,
            createdAt: r.createdAt,
          }))
        )
        fileBuffer = Buffer.from(csv, 'utf-8')
      } else {
        if (data.reportType === 'attendee_list') {
          fileBuffer = await generateAttendeeListPdf(event?.title ?? 'Event', attendees)
        } else {
          const [confirmed, cancelled] = await analyticsRepo.getRegistrationStats(data.eventId)
          const capacity = event?.capacity ?? 0
          fileBuffer = await generateSummaryPdf({
            eventTitle: event?.title ?? 'Event',
            totalRegistrations: confirmed + cancelled,
            capacity,
            utilizationPercentage: capacity > 0 ? Math.round((confirmed / capacity) * 1000) / 10 : 0,
            cancelled,
            active: confirmed,
          })
        }
      }

      const fileName = `report-${data.reportId}.${data.format}`
      const filePath = path.join(REPORTS_DIR, fileName)
      await fs.writeFile(filePath, fileBuffer)

      await analyticsRepo.updateReport(data.reportId, {
        fileUrl: filePath,
        dataSnapshot: { attendee_count: registrations.length, generated_at: new Date().toISOString() },
      })
    } catch (error) {
      console.error('Report worker error:', error)
      throw error
    }
  })
}
