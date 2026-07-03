import { Request, Response, NextFunction } from 'express'
import { AuthenticatedRequest } from '../middleware/authenticate.js'
import * as eventService from '../services/event.service.js'
import { UnauthorizedError } from '../utils/errors.js'

export async function list(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const query: Record<string, unknown> = { ...req.query }
    if (query.organizerId === 'me') {
      if (!req.user) {
        throw new UnauthorizedError('Authentication required to filter by your events')
      }
      query.organizerId = req.user.userId
    }
    const result = await eventService.listEvents(query)
    res.status(200).json(result)
  } catch (error) {
    next(error)
  }
}

export async function getById(req: Request, res: Response, next: NextFunction) {
  try {
    const event = await eventService.getEvent(String(req.params.id))
    res.status(200).json(event)
  } catch (error) {
    next(error)
  }
}

export async function create(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const event = await eventService.createEvent(req.body, req.user!.userId)
    res.status(201).json(event)
  } catch (error) {
    next(error)
  }
}

export async function update(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const event = await eventService.updateEvent(
      String(req.params.id),
      req.body,
      req.user!.userId,
      req.user!.role as any
    )
    res.status(200).json(event)
  } catch (error) {
    next(error)
  }
}

export async function remove(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    await eventService.deleteEvent(String(req.params.id), req.user!.userId, req.user!.role as any)
    res.status(204).send()
  } catch (error) {
    next(error)
  }
}

export async function listRegistrations(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const page = parseInt(String(req.query.page)) || 1
    const limit = parseInt(String(req.query.limit)) || 20

    const result = await eventService.getEventRegistrations(
      String(req.params.id),
      page,
      limit,
      req.user!.userId,
      req.user!.role as any
    )
    res.status(200).json(result)
  } catch (error) {
    next(error)
  }
}
