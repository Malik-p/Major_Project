import dotenv from "dotenv";

dotenv.config({
  path: new URL("../.env", import.meta.url),
});

import { connectDatabase, disconnectDatabase } from "./config/db.js";
import { createApp } from "./app.js";
import { demoModeEnabled, demoWorkspaceExists, seedDemoWorkspace } from "./demo/seedDemo.js";

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 24) {
  throw new Error(
    "JWT_SECRET is missing or too short. Create a root .env file from .env.example and set JWT_SECRET to a private random value of at least 24 characters.",
  );
}

const SHUTDOWN_TIMEOUT_MS = 10_000;
const app = createApp();
const port = Number(process.env.PORT ?? 4000);
let server = null;

function listen() {
  return new Promise((resolve, reject) => {
    const instance = app.listen(port, () => resolve(instance));
    instance.once("error", (error) => {
      if (error.code === "EADDRINUSE") {
        reject(new Error(`Port ${port} is already in use. Stop the other process or set a different PORT in .env.`));
      } else {
        reject(error);
      }
    });
  });
}

/** Stops accepting requests, lets in-flight ones finish, then closes MongoDB. */
async function shutdown(signal) {
  console.log(`${signal} received: shutting down DevIntel API...`);
  const forceExit = setTimeout(() => {
    console.error(`Shutdown did not finish within ${SHUTDOWN_TIMEOUT_MS / 1000}s; exiting.`);
    process.exit(1);
  }, SHUTDOWN_TIMEOUT_MS);
  forceExit.unref();
  try {
    if (server) {
      server.closeIdleConnections();
      await new Promise((resolve) => server.close(resolve));
    }
    await disconnectDatabase();
    console.log("DevIntel API stopped.");
  } catch (error) {
    console.error("Error during shutdown:", error.message);
    process.exitCode = 1;
  } finally {
    clearTimeout(forceExit);
  }
}

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, () => shutdown(signal));
}

connectDatabase()
  .then(async () => {
    if (demoModeEnabled() && !(await demoWorkspaceExists())) {
      await seedDemoWorkspace();
      console.log("Demo workspace seeded (demo@devintel.local).");
    }
  })
  .then(listen)
  .then((instance) => {
    server = instance;
    console.log(`DevIntel API listening on port ${port}`);
  })
  .catch(async (error) => {
    console.error("Failed to start DevIntel API:", error.message);
    await disconnectDatabase().catch(() => {});
    process.exitCode = 1;
  });
