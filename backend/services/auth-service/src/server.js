
import "dotenv/config";

import { createServer } from "node:http";
import app from "./app.js";
import { env } from "./config/env.js";
import {
  connectDatabase,
  closeDatabase,
} from "./config/database.js";

const server = createServer(app);

let isShuttingDown = false;

const startServer = async () => {
  try {
    // Verify PostgreSQL connection before starting HTTP server
    await connectDatabase();

    server.listen(env.PORT, env.HOST, () => {
      console.log(
        `Auth Service running on http://localhost:${env.PORT}`
      );
    });
  } catch (error) {
    console.error("Failed to start Auth Service:", error.message);
    process.exitCode = 1;
  }
};

const shutdown = async (signal) => {
  if (isShuttingDown) return;

  isShuttingDown = true;
  console.log(`${signal} received. Shutting down...`);

  server.close(async (error) => {
    try {
      await closeDatabase();

      if (error) {
        console.error("HTTP server shutdown error:", error);
        process.exitCode = 1;
        return;
      }

      console.log("Auth Service shut down successfully.");
    } catch (shutdownError) {
      console.error("Shutdown error:", shutdownError);
      process.exitCode = 1;
    }
  });
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

server.on("error", (error) => {
  console.error("HTTP server error:", error);
  process.exitCode = 1;
});

startServer();
