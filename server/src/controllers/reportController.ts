import type { NextFunction, Request, Response } from "express";
import {
  createReport,
  getPublicReport,
  getPublicStats,
  listPublicReports,
  type CreateReportResult,
} from "../services/reportService.js";
import { listNeighborhoodNames } from "../repositories/neighborhoodRepository.js";
import type { CreateReportInput, ListReportsQuery, ReportIdParams } from "../schemas/report.js";

export async function createReportHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const input = req.body as CreateReportInput;
    const photos = req.files instanceof Array ? req.files : [];
    const created: CreateReportResult = await createReport({ input, photos });
    res.status(201).json(created);
  } catch (error) {
    next(error);
  }
}

export async function listReportsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const query = req.query as unknown as ListReportsQuery;
    res.status(200).json(await listPublicReports(query));
  } catch (error) {
    next(error);
  }
}

export async function getStatsHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    res.status(200).json(await getPublicStats());
  } catch (error) {
    next(error);
  }
}

export async function getReportDetailHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { id } = req.params as ReportIdParams;
    res.status(200).json({ report: await getPublicReport(id) });
  } catch (error) {
    next(error);
  }
}

export async function listNeighborhoodsHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const names = await listNeighborhoodNames();
    res.status(200).json({ neighborhoods: names });
  } catch (error) {
    next(error);
  }
}
