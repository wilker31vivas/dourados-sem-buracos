import type { NextFunction, Request, Response } from "express";
import { checkHealth } from "../services/healthService.js";

export async function getHealth(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const health = await checkHealth();
    res.status(200).json(health);
  } catch (error) {
    next(error);
  }
}
