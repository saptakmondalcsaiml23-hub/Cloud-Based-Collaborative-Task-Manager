import cors from "cors";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";

import { env } from "./config";
import { requireAuth } from "./middleware/auth";
import { errorHandler } from "./middleware/error-handler";
import activityRoutes from "./routes/activity";
import authRoutes from "./routes/auth";
import taskRoutes from "./routes/tasks";
import workspaceRoutes from "./routes/workspaces";

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin: env.CLIENT_URL,
      credentials: true
    })
  );
  app.use(helmet());
  app.use(morgan("dev"));
  app.use(express.json());

  app.get("/health", (_request, response) => {
    response.json({ status: "ok" });
  });

  app.use("/api/auth", authRoutes);
  app.use("/api/workspaces", requireAuth, workspaceRoutes);
  app.use("/api", requireAuth, taskRoutes);
  app.use("/api", requireAuth, activityRoutes);

  app.use(errorHandler);

  return app;
}