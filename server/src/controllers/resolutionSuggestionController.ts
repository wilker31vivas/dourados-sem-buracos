import type { NextFunction, Request, Response } from "express";
import type { ReportIdParams, CreateSuggestionInput } from "../schemas/report.js";
import type { AdminSuggestionsQuery, SuggestionIdParams } from "../schemas/admin.js";
import {
  acceptSuggestion,
  createResolutionSuggestion,
  dismissSuggestion,
  listResolutionSuggestions,
} from "../services/resolutionSuggestionService.js";

// POST /api/reports/:id/resolution-suggestions — public, one optional photo
// already parsed by multer into req.file.
export async function createSuggestionHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { id } = req.params as ReportIdParams;
    const input = req.body as CreateSuggestionInput;
    const created = await createResolutionSuggestion({ reportId: id, input, photo: req.file });
    res.status(201).json(created);
  } catch (error) {
    next(error);
  }
}

export async function listSuggestionsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { status } = req.query as AdminSuggestionsQuery;
    const suggestions = await listResolutionSuggestions(status);
    res.status(200).json({ suggestions });
  } catch (error) {
    next(error);
  }
}

export async function acceptSuggestionHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { id } = req.params as SuggestionIdParams;
    await acceptSuggestion(id);
    res.status(200).json({ ok: true });
  } catch (error) {
    next(error);
  }
}

export async function dismissSuggestionHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { id } = req.params as SuggestionIdParams;
    await dismissSuggestion(id);
    res.status(200).json({ ok: true });
  } catch (error) {
    next(error);
  }
}
