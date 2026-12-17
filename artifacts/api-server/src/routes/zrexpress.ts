import { Router, type IRouter, type Response } from "express";
import { requireAdminAuth } from "../middlewares/admin-auth";
import {
  ZrExpressError,
  fetchZrExpressRates,
  testZrExpressAuth,
} from "../lib/zrexpress";

const router: IRouter = Router();

function sendZrExpressError(res: Response, error: ZrExpressError): void {
  if (error.retryAfterSeconds !== undefined) {
    res.setHeader("Retry-After", String(error.retryAfterSeconds));
  }
  res.status(error.httpStatus).json({
    error: error.message,
    code: error.code,
    ...(error.upstreamStatus !== undefined ? { upstreamStatus: error.upstreamStatus } : {}),
  });
}

router.get("/admin/zrexpress/auth-test", requireAdminAuth, async (_req, res, next) => {
  try {
    const result = await testZrExpressAuth();
    res.json({ ok: true, ...result });
  } catch (error) {
    if (error instanceof ZrExpressError) {
      sendZrExpressError(res, error);
      return;
    }
    next(error);
  }
});

router.get("/admin/zrexpress/rates", requireAdminAuth, async (_req, res, next) => {
  try {
    const summary = await fetchZrExpressRates();
    res.json(summary);
  } catch (error) {
    if (error instanceof ZrExpressError) {
      sendZrExpressError(res, error);
      return;
    }
    next(error);
  }
});

export default router;
