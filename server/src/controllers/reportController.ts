import type { NextFunction, Request, Response } from "express";
import { createReport, type CreateReportResult } from "../services/reportService.js";
import { listNeighborhoodNames } from "../repositories/neighborhoodRepository.js";
import type { CreateReportInput } from "../schemas/report.js";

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
