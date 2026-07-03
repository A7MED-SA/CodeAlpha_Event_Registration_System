import nodemailer from 'nodemailer'
import { env } from '../config/env.js'
import { emailQueue } from '../config/queue.js'
import * as notifRepo from '../repositories/notification.repository.js'
import * as templateRepo from '../repositories/email-template.repository.js'
import type { User, Event, Registration } from '@prisma/client'

const transporter = nodemailer.createTransport({
  host: env.SMTP_HOST,
  port: env.SMTP_PORT,
  auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
})

const DEFAULT_TEMPLATES: Record<string, { subject: string; body: string; variables: string[] }> = {
  registration_confirmation: {
    subject: 'Registration Confirmed: {{event_title}}',
    body: 'Hello {{user_name}},\n\nYour registration for {{event_title}} on {{event_date}} at {{event_location}} is confirmed.\n\nRegistration ID: {{registration_id}}\n\nYou can manage your registration here: {{cancel_link}}',
    variables: ['user_name', 'event_title', 'event_date', 'event_location', 'registration_id', 'cancel_link'],
  },
  cancellation_notice: {
    subject: 'Registration Cancelled: {{event_title}}',
    body: 'Hello {{user_name}},\n\nYour registration for {{event_title}} on {{event_date}} has been cancelled.\n\nIf this was a mistake, please register again.',
    variables: ['user_name', 'event_title', 'event_date'],
  },
  event_update: {
    subject: 'Event Updated: {{event_title}}',
    body: 'Hello {{user_name}},\n\nThe event {{event_title}} has been updated.\n\nUpdated Date: {{event_date}}\nLocation: {{event_location}}',
    variables: ['user_name', 'event_title', 'event_date', 'event_location'],
  },
  event_reminder: {
    subject: 'Reminder: {{event_title}} Tomorrow!',
    body: 'Hello {{user_name}},\n\nThis is a reminder that {{event_title}} is happening tomorrow at {{event_date}}.\n\nLocation: {{event_location}}',
    variables: ['user_name', 'event_title', 'event_date', 'event_location'],
  },
}

function renderTemplate(template: { subject: string; body: string }, variables: Record<string, string>) {
  let subject = template.subject
  let body = template.body
  for (const [key, value] of Object.entries(variables)) {
    const regex = new RegExp(`\\{\\{${key}\\}\\}`, 'g')
    subject = subject.replace(regex, value)
    body = body.replace(regex, value)
  }
  return { subject, body }
}

async function loadOrGetTemplate(templateName: string) {
  const dbTemplate = await templateRepo.findTemplateByName(templateName)
  if (dbTemplate) {
    return { subject: dbTemplate.subject, body: dbTemplate.body, variables: dbTemplate.variables }
  }
  const fallback = DEFAULT_TEMPLATES[templateName]
  if (fallback) {
    await templateRepo.createTemplate({
      name: templateName,
      subject: fallback.subject,
      body: fallback.body,
      variables: fallback.variables,
    })
    return fallback
  }
  throw new Error(`Unknown template: ${templateName}`)
}

export async function sendRegistrationConfirmation(
  user: User,
  event: Event,
  registration: Registration,
  cancelLink: string
) {
  const template = await loadOrGetTemplate('registration_confirmation')
  const formattedDate = event.date.toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })
  const { subject, body } = renderTemplate(template, {
    user_name: user.name,
    event_title: event.title,
    event_date: formattedDate,
    event_location: event.location,
    registration_id: registration.id,
    cancel_link: cancelLink,
  })
  await enqueueEmail(user, event.id, subject, body)
}

export async function sendCancellationNotice(user: User, event: Event) {
  const template = await loadOrGetTemplate('cancellation_notice')
  const formattedDate = event.date.toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })
  const { subject, body } = renderTemplate(template, {
    user_name: user.name,
    event_title: event.title,
    event_date: formattedDate,
  })
  await enqueueEmail(user, event.id, subject, body)
}

export async function sendEventUpdate(user: User, event: Event) {
  const template = await loadOrGetTemplate('event_update')
  const formattedDate = event.date.toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })
  const { subject, body } = renderTemplate(template, {
    user_name: user.name,
    event_title: event.title,
    event_date: formattedDate,
    event_location: event.location,
  })
  await enqueueEmail(user, event.id, subject, body)
}

export async function scheduleEventReminder(event: Event, user: User) {
  const template = await loadOrGetTemplate('event_reminder')
  const formattedDate = event.date.toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })
  const { subject, body } = renderTemplate(template, {
    user_name: user.name,
    event_title: event.title,
    event_date: formattedDate,
    event_location: event.location,
  })
  await enqueueEmail(user, event.id, subject, body)
}

async function enqueueEmail(user: User, eventId: string | null, subject: string, body: string) {
  let notificationId: string

  try {
    const notification = await notifRepo.createNotification({
      userId: user.id,
      eventId,
      subject,
      body,
      status: 'QUEUED',
    })
    notificationId = notification.id
  } catch {
    return
  }

  try {
    await emailQueue.add(
      { notificationId, to: user.email, subject, body },
      { attempts: 3, backoff: { type: 'exponential', delay: 2000 } }
    )
  } catch {
    await processInline(notificationId, user.email, subject, body)
  }
}

async function processInline(notificationId: string, to: string, subject: string, body: string) {
  try {
    await transporter.sendMail({
      from: env.EMAIL_FROM,
      to,
      subject,
      text: body,
    })
    await notifRepo.updateNotificationStatus(notificationId, 'SENT', new Date())
  } catch {
    await notifRepo.updateNotificationStatus(notificationId, 'FAILED')
  }
}

export async function processEmailNotification(notificationId: string, to: string, subject: string, body: string) {
  await processInline(notificationId, to, subject, body)
}
