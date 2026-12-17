import { Router, type IRouter, type Response } from "express";
import { db, deliveryRatesTable } from "@workspace/db";
import { requireAdminAuth } from "../middlewares/admin-auth";
import {
  ZrExpressError,
  fetchZrExpressRates,
  testZrExpressAuth,
} from "../lib/zrexpress";
import { compareDeliveryRates } from "../lib/zrexpress-comparison";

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

router.get("/admin/zrexpress/rates-comparison", requireAdminAuth, async (_req, res, next) => {
  try {
    const [dbRates, zrSummary] = await Promise.all([
      db
        .select({
          wilayaCode: deliveryRatesTable.wilayaCode,
          wilaya: deliveryRatesTable.wilaya,
          homeDeliveryDa: deliveryRatesTable.homeDeliveryDa,
          bureauDeliveryDa: deliveryRatesTable.bureauDeliveryDa,
        })
        .from(deliveryRatesTable)
        .orderBy(deliveryRatesTable.wilayaCode),
      fetchZrExpressRates(),
    ]);
    res.json(compareDeliveryRates(dbRates, zrSummary));
  } catch (error) {
    if (error instanceof ZrExpressError) {
      sendZrExpressError(res, error);
      return;
    }
    next(error);
  }
});

export default router;
