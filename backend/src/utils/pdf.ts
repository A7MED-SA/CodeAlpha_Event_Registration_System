import PDFDocument from 'pdfkit'

export interface AttendeeRow {
  name: string
  email: string
  status: string
  registeredAt: string
}

export function generateAttendeeListPdf(
  eventTitle: string,
  attendees: AttendeeRow[]
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 30, size: 'A4' })
    const chunks: Buffer[] = []

    doc.on('data', (chunk: Buffer) => chunks.push(chunk))
    doc.on('end', () => resolve(Buffer.concat(chunks)))
    doc.on('error', reject)

    doc.fontSize(18).text(eventTitle, { align: 'center' })
    doc.fontSize(12).text('Attendee List', { align: 'center' })
    doc.moveDown(1.5)

    const headers = ['Name', 'Email', 'Status', 'Registered At']
    const columnWidths = [100, 200, 80, 120]
    const startX = 30
    let y = doc.y

    doc.fontSize(10).font('Helvetica-Bold')
    let x = startX
    for (let i = 0; i < headers.length; i++) {
      doc.text(headers[i], x, y, { width: columnWidths[i], align: 'left' })
      x += columnWidths[i]
    }

    y += 20
    doc.font('Helvetica')

    for (const attendee of attendees) {
      if (y > 750) {
        doc.addPage()
        y = 30
      }

      x = startX
      const row = [attendee.name, attendee.email, attendee.status, attendee.registeredAt]
      for (let i = 0; i < row.length; i++) {
        doc.text(row[i], x, y, { width: columnWidths[i], align: 'left' })
        x += columnWidths[i]
      }
      y += 20
    }

    doc.end()
  })
}

export function generateSummaryPdf(summary: {
  eventTitle: string
  totalRegistrations: number
  capacity: number
  utilizationPercentage: number
  cancelled: number
  active: number
}): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 30, size: 'A4' })
    const chunks: Buffer[] = []

    doc.on('data', (chunk: Buffer) => chunks.push(chunk))
    doc.on('end', () => resolve(Buffer.concat(chunks)))
    doc.on('error', reject)

    doc.fontSize(18).text(summary.eventTitle, { align: 'center' })
    doc.fontSize(14).text('Event Summary Report', { align: 'center' })
    doc.moveDown(2)

    const items = [
      ['Total Registrations', String(summary.totalRegistrations)],
      ['Capacity', String(summary.capacity)],
      ['Utilization', `${summary.utilizationPercentage}%`],
      ['Cancelled', String(summary.cancelled)],
      ['Active', String(summary.active)],
    ]

    doc.fontSize(12)
    for (const [label, value] of items) {
      doc.text(`${label}: ${value}`, { indent: 40 })
      doc.moveDown(0.5)
    }

    doc.end()
  })
}
