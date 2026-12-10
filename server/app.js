import fs from "node:fs";
import { fileURLToPath } from "node:url";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";

import { getDatabaseStatus } from "./config/db.js";
import api from "./routes/api.js";
import { errorHandler, notFound } from "./middleware/errors.js";

/**
 * Builds the Express application without connecting to MongoDB or listening on a port,
 * so it can be started by server/index.js or exercised directly in tests.
 */
export function createApp() {
  const app = express();

  // Behind a hosting proxy (Render, Railway, Nginx) set TRUST_PROXY to the number of proxy
  // hops so req.ip, and with it the auth rate limit, uses the real client address.
  const proxyHops = Number(process.env.TRUST_PROXY);
  if (Number.isInteger(proxyHops) && proxyHops > 0) app.set("trust proxy", proxyHops);

  app.use(helmet());

  app.use(
    cors({
      origin: process.env.CLIENT_URL ?? "http://localhost:5173",
    }),
  );

  app.use(express.json({ limit: "1mb" }));

  app.use(
    "/api/v1/auth",
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 100,
    }),
  );

  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", database: getDatabaseStatus() });
  });

  app.use("/api/v1", api);

  // Serve the production build (npm run build) from the same origin when it exists.
  const distDir = fileURLToPath(new URL("../dist", import.meta.url));
  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get(/^\/(?!api).*/, (req, res) => res.sendFile("index.html", { root: distDir }));
  }

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
