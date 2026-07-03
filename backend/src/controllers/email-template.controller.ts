import { Request, Response, NextFunction } from 'express'
import * as templateRepo from '../repositories/email-template.repository.js'
import { NotFoundError } from '../utils/errors.js'

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const template = await templateRepo.createTemplate(req.body)
    res.status(201).json(template)
  } catch (error) {
    next(error)
  }
}

export async function list(_req: Request, res: Response, next: NextFunction) {
  try {
    const templates = await templateRepo.listTemplates()
    res.status(200).json(templates)
  } catch (error) {
    next(error)
  }
}

export async function update(req: Request, res: Response, next: NextFunction) {
  try {
    const existing = await templateRepo.findTemplateById(String(req.params.id))
    if (!existing) {
      throw new NotFoundError('EmailTemplate')
    }
    const template = await templateRepo.updateTemplate(String(req.params.id), req.body)
    res.status(200).json(template)
  } catch (error) {
    next(error)
  }
}

export async function getById(req: Request, res: Response, next: NextFunction) {
  try {
    const template = await templateRepo.findTemplateById(String(req.params.id))
    if (!template) {
      throw new NotFoundError('EmailTemplate')
    }
    res.status(200).json(template)
  } catch (error) {
    next(error)
  }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
  try {
    const existing = await templateRepo.findTemplateById(String(req.params.id))
    if (!existing) {
      throw new NotFoundError('EmailTemplate')
    }
    await templateRepo.deleteTemplate(String(req.params.id))
    res.status(204).send()
  } catch (error) {
    next(error)
  }
}
