import { emailQueue } from '../config/queue.js'
import { processEmailNotification } from '../services/email.service.js'

export function startEmailWorker() {
  emailQueue.process(async (job) => {
    const { notificationId, to, subject, body } = job.data as {
      notificationId: string
      to: string
      subject: string
      body: string
    }

    await processEmailNotification(notificationId, to, subject, body)
  })
}
