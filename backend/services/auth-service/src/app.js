
import express from "express";
import helmet from "helmet";
import cors from "cors";
import pinoHttp from "pino-http";

const app = express();

// Security headers
app.use(helmet());

// Allow requests from our frontend
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || "http://localhost:5173",
    credentials: true,
  })
);

// Parse incoming JSON requests
app.use(express.json({ limit: "10kb" }));

// Parse URL-encoded request bodies
app.use(express.urlencoded({ extended: true }));

// HTTP request logging
app.use(pinoHttp());

// Service health check
app.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    service: "auth-service",
    status: "healthy",
    timestamp: new Date().toISOString(),
  });
});

// Handle unknown routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`,
  });
});

// Central error handler
app.use((err, req, res, next) => {
  req.log?.error(err);

  res.status(err.statusCode || 500).json({
    success: false,
    message: err.statusCode ? err.message : "Internal server error",
  });
});

export default app;
