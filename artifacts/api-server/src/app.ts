import express, { type ErrorRequestHandler, type Express } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import router from "./routes";
import { logger } from "./lib/logger";
import { createRateLimit } from "./middlewares/rate-limit";

const app: Express = express();
// Render's managed edge/reverse proxy sits 1 hop in front of the Express server.
// Trusting 1 hop makes req.ip use the client IP appended by Render's proxy
// without trusting arbitrary client-spoofed X-Forwarded-For entries.
app.set("trust proxy", 1);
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

const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  logger.error({ err, method: req.method, url: req.originalUrl }, "Unhandled API error");
  if (res.headersSent) return;
  const status =
    typeof err === "object" && err !== null && "status" in err && typeof err.status === "number"
      ? err.status
      : 500;
  const message = status < 500 && err instanceof Error ? err.message : "Internal server error";
  res.status(status).json({ error: message });
};

app.use(errorHandler);

export default app;
