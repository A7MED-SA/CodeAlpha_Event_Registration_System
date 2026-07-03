import { prisma } from '../config/database.js'
import type { EmailTemplate, Prisma } from '@prisma/client'

export function findTemplateByName(name: string): Promise<EmailTemplate | null> {
  return prisma.emailTemplate.findUnique({ where: { name } })
}

export function createTemplate(
  data: Prisma.EmailTemplateUncheckedCreateInput
): Promise<EmailTemplate> {
  return prisma.emailTemplate.create({ data })
}

export function listTemplates(): Promise<EmailTemplate[]> {
  return prisma.emailTemplate.findMany({ orderBy: { createdAt: 'desc' } })
}

export function findTemplateById(id: string): Promise<EmailTemplate | null> {
  return prisma.emailTemplate.findUnique({ where: { id } })
}

export function updateTemplate(
  id: string,
  data: Prisma.EmailTemplateUpdateInput
): Promise<EmailTemplate> {
  return prisma.emailTemplate.update({ where: { id }, data })
}

export function deleteTemplate(id: string): Promise<EmailTemplate> {
  return prisma.emailTemplate.delete({ where: { id } })
}
