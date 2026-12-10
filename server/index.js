import dotenv from "dotenv";

dotenv.config({
  path: new URL("../.env", import.meta.url),
});

import { connectDatabase } from "./config/db.js";
import { createApp } from "./app.js";
import { demoModeEnabled, demoWorkspaceExists, seedDemoWorkspace } from "./demo/seedDemo.js";

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 24) {
  throw new Error(
    "JWT_SECRET is missing or too short. Create a root .env file from .env.example and set JWT_SECRET to a private random value of at least 24 characters.",
  );
}

const app = createApp();
const port = Number(process.env.PORT ?? 4000);

connectDatabase()
  .then(async () => {
    if (demoModeEnabled() && !(await demoWorkspaceExists())) {
      await seedDemoWorkspace();
      console.log("Demo workspace seeded (demo@devintel.local).");
    }
  })
  .then(() => {
    app.listen(port, () => {
      console.log(`DevIntel API listening on port ${port}`);
    });
  })
  .catch((error) => {
    console.error("Failed to start DevIntel API:", error.message);
    process.exitCode = 1;
  });
