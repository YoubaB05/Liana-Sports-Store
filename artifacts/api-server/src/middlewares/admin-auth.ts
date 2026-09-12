import type { RequestHandler } from "express";

export const requireAdminAuth: RequestHandler = (req, res, next) => {
  const configuredToken = process.env.ADMIN_TOKEN?.trim();
  const authorization = req.header("authorization");
  const token = authorization?.startsWith("Bearer ")
    ? authorization.slice("Bearer ".length).trim()
    : null;

  if (!configuredToken) {
    res.status(503).json({ error: "Admin access is not configured" });
    return;
  }

  if (!token || token !== configuredToken) {
    res.status(401).json({ error: "Admin authentication required" });
    return;
  }

  next();
};