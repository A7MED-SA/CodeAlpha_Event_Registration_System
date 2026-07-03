import { Response, NextFunction } from 'express'
import { AuthenticatedRequest } from '../middleware/authenticate.js'
import * as analyticsService from '../services/analytics.service.js'
import fs from 'fs/promises'
import path from 'path'

export async function getDashboard(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const result = await analyticsService.getDashboard(
      String(req.params.id),
      req.user!.userId,
      req.user!.role
    )
    res.status(200).json(result)
  } catch (error) {
    next(error)
  }
}

export async function getTrends(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const result = await analyticsService.getTrends(
      String(req.params.id),
      req.user!.userId,
      req.user!.role,
      req.query as any
    )
    res.status(200).json(result)
  } catch (error) {
    next(error)
  }
}

export async function exportReport(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const result = await analyticsService.exportReport(
      String(req.params.id),
      req.user!.userId,
      req.user!.role,
      req.body
    )
    res.status(202).json(result)
  } catch (error) {
    next(error)
  }
}

export async function downloadReport(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const report = await analyticsService.downloadReport(
      String(req.params.id),
      req.user!.userId,
      req.user!.role
    )

    const filePath = path.resolve(report.fileUrl!)
    const content = await fs.readFile(filePath)

    const contentType = report.format === 'pdf' ? 'application/pdf' : 'text/csv'
    const disposition = `attachment; filename="report-${report.id}.${report.format}"`

    res.setHeader('Content-Type', contentType)
    res.setHeader('Content-Disposition', disposition)
    res.status(200).send(content)
  } catch (error) {
    next(error)
  }
}

export async function getSystemStats(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const result = await analyticsService.getSystemStats(req.user!.userId, req.user!.role)
    res.status(200).json(result)
  } catch (error) {
    next(error)
  }
}
