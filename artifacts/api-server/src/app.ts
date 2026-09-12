import express, { type Express } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import router from "./routes";
import { logger } from "./lib/logger";
import { createRateLimit } from "./middlewares/rate-limit";

const app: Express = express();
const configuredOrigins = process.env.PUBLIC_ORIGIN?.split(",").map((origin) => origin.trim()).filter(Boolean) ?? [];
const corsOrigins = configuredOrigins.length > 0
  ? [...configuredOrigins, "https://liana-sports-store.onrender.com"]
  : true;

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);
app.use(cors({ origin: corsOrigins }));
app.use(express.json({ limit: "32kb" }));
app.use(express.urlencoded({ extended: true, limit: "32kb" }));

app.use("/api/orders", createRateLimit({ windowMs: 15 * 60 * 1000, limit: 8, message: "Too many order attempts. Please try again later." }));
app.use("/api/events", createRateLimit({ windowMs: 60 * 1000, limit: 120, message: "Too many analytics events. Please try again later." }));

app.use("/api", router);

export default app;
