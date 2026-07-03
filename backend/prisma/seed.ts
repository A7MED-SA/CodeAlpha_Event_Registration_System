import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcrypt'

const prisma = new PrismaClient()

const DEFAULT_TEMPLATES = [
  {
    name: 'registration_confirmation',
    subject: 'Registration Confirmed: {{event_title}}',
    body: 'Hello {{user_name}},\n\nYour registration for {{event_title}} on {{event_date}} at {{event_location}} is confirmed.\n\nRegistration ID: {{registration_id}}\n\nYou can manage your registration here: {{cancel_link}}',
    variables: ['user_name', 'event_title', 'event_date', 'event_location', 'registration_id', 'cancel_link'],
  },
  {
    name: 'cancellation_notice',
    subject: 'Registration Cancelled: {{event_title}}',
    body: 'Hello {{user_name}},\n\nYour registration for {{event_title}} on {{event_date}} has been cancelled.\n\nIf this was a mistake, please register again.',
    variables: ['user_name', 'event_title', 'event_date'],
  },
  {
    name: 'event_update',
    subject: 'Event Updated: {{event_title}}',
    body: 'Hello {{user_name}},\n\nThe event {{event_title}} has been updated.\n\nUpdated Date: {{event_date}}\nLocation: {{event_location}}',
    variables: ['user_name', 'event_title', 'event_date', 'event_location'],
  },
  {
    name: 'event_reminder',
    subject: 'Reminder: {{event_title}} Tomorrow!',
    body: 'Hello {{user_name}},\n\nThis is a reminder that {{event_title}} is happening tomorrow at {{event_date}}.\n\nLocation: {{event_location}}',
    variables: ['user_name', 'event_title', 'event_date', 'event_location'],
  },
]

async function seedAdmin() {
  const adminEmail = 'admin@example.com'
  const existing = await prisma.user.findUnique({ where: { email: adminEmail } })

  if (!existing) {
    const passwordHash = await bcrypt.hash('Admin123!', 12)
    await prisma.user.create({
      data: {
        email: adminEmail,
        passwordHash,
        name: 'System Admin',
        role: 'ADMIN',
      },
    })
    console.log('Default ADMIN user created.')
  } else {
    console.log('ADMIN user already exists.')
  }
}

async function main() {
  await seedAdmin()

  for (const template of DEFAULT_TEMPLATES) {
    await prisma.emailTemplate.upsert({
      where: { name: template.name },
      create: template,
      update: template,
    })
  }
  console.log('Default email templates seeded.')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
