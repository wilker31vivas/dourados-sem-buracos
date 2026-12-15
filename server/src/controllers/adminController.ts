import type { NextFunction, Request, Response } from "express";
import { AppError } from "../errors/AppError.js";
import {
  SESSION_COOKIE_NAME,
  sessionClearCookieOptions,
} from "../middlewares/session.js";
import type {
  AdminReportsQuery,
  LoginInput,
  RejectReportInput,
  DuplicateReportInput,
} from "../schemas/admin.js";
import type { ReportIdParams } from "../schemas/report.js";
import {
  approveReport,
  authenticateAdmin,
  getAdminById,
  getNearbyReports,
  getReportDetail,
  listModerationReports,
  markDuplicateReport,
  rejectReport,
  resolveReport,
} from "../services/adminService.js";

// promisified session helpers
function regenerateSession(req: Request): Promise<void> {
  return new Promise((resolve, reject) => {
    req.session.regenerate((err: unknown) => (err ? reject(err) : resolve()));
  });
}

function saveSession(req: Request): Promise<void> {
  return new Promise((resolve, reject) => {
    req.session.save((err: unknown) => (err ? reject(err) : resolve()));
  });
}

function destroySession(req: Request): Promise<void> {
  return new Promise((resolve, reject) => {
    req.session.destroy((err: unknown) => (err ? reject(err) : resolve()));
  });
}

export async function loginHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const input = req.body as LoginInput;
    const admin = await authenticateAdmin(input);
    // Regenerate before storing the id: prevents session fixation, where an
    // attacker plants a known session cookie and reuses it after login.
    await regenerateSession(req);
    req.session.adminId = admin.id;
    await saveSession(req);
    res.status(200).json({ admin });
  } catch (error) {
    next(error);
  }
}

export async function logoutHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    await destroySession(req);
    res.clearCookie(SESSION_COOKIE_NAME, sessionClearCookieOptions);
    res.status(200).json({ ok: true });
  } catch (error) {
    next(error);
  }
}

export async function meHandler(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const adminId = req.session.adminId;
    if (!adminId) {
      throw new AppError(401, "UNAUTHORIZED", "Faça login para acessar o painel de moderação.");
    }
    const admin = await getAdminById(adminId);
    res.status(200).json({ admin });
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
    const { status } = req.query as AdminReportsQuery;
    const reports = await listModerationReports(status);
    res.status(200).json({ reports });
  } catch (error) {
    next(error);
  }
}

export async function getReportHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { id } = req.params as ReportIdParams;
    const report = await getReportDetail(id);
    res.status(200).json({ report });
  } catch (error) {
    next(error);
  }
}

export async function nearbyReportsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { id } = req.params as ReportIdParams;
    const reports = await getNearbyReports(id);
    res.status(200).json({ reports });
  } catch (error) {
    next(error);
  }
}

export async function approveReportHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { id } = req.params as ReportIdParams;
    await approveReport(id);
    res.status(200).json({ ok: true });
  } catch (error) {
    next(error);
  }
}

export async function rejectReportHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { id } = req.params as ReportIdParams;
    const { reason } = req.body as RejectReportInput;
    await rejectReport(id, reason);
    res.status(200).json({ ok: true });
  } catch (error) {
    next(error);
  }
}

export async function duplicateReportHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { id } = req.params as ReportIdParams;
    const { duplicate_of } = req.body as DuplicateReportInput;
    await markDuplicateReport(id, duplicate_of);
    res.status(200).json({ ok: true });
  } catch (error) {
    next(error);
  }
}

export async function resolveReportHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { id } = req.params as ReportIdParams;
    await resolveReport(id);
    res.status(200).json({ ok: true });
  } catch (error) {
    next(error);
  }
}
