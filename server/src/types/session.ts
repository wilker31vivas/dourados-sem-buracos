import "express-session";

// Declaration merging: adds our admin id to the session object so
// req.session.adminId is typed everywhere (see middlewares/requireAuth.ts).
declare module "express-session" {
  interface SessionData {
    adminId?: string;
  }
}
