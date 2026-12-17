import { Router, type IRouter } from "express";
import healthRouter from "./health";
import storefrontRouter from "./storefront";
import zrexpressRouter from "./zrexpress";

const router: IRouter = Router();

router.use(healthRouter);
router.use(storefrontRouter);
router.use(zrexpressRouter);

export default router;
