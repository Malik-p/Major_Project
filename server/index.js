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

const app = createApp();
const port = Number(process.env.PORT ?? 4000);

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

connectDatabase()
  .then(async () => {
    if (demoModeEnabled() && !(await demoWorkspaceExists())) {
      await seedDemoWorkspace();
      console.log("Demo workspace seeded (demo@devintel.local).");
    }
  })
  .then(listen)
  .then(() => {
    console.log(`DevIntel API listening on port ${port}`);
  })
  .catch(async (error) => {
    console.error("Failed to start DevIntel API:", error.message);
    await disconnectDatabase().catch(() => {});
    process.exitCode = 1;
  });
