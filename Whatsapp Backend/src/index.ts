import express, { Express, Request, Response, NextFunction } from "express";
import cors from "cors";
import { createServer } from "http";
import morgan from "morgan";
import compression from "compression";
import helmet from "helmet";
import { initSocket } from "./socket";
import routes from "./shared/routes";
import { ApiError } from "./shared/utils/errors.utils";
import { config } from "./shared/config";

const app: Express = express();
const httpServer = createServer(app);

// Initialize Socket.io
initSocket(httpServer);
console.log("✅ Socket.io initialized");

// ========================
// ✅ MIDDLEWARES
// ========================

// Security Headers
app.use(helmet());

// CORS
app.use(
  cors({
    origin: config.clientUrl,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    credentials: true,
  })
);

// Body parsers
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(compression());

// Performance Logger Middleware
app.use((req: Request, res: Response, next: NextFunction) => {
  const start = Date.now();
  res.on("finish", () => {
    const duration = Date.now() - start;
    if (duration > 150) {
      console.log(`\x1b[33m⚠️ SLOW ENDPOINT: ${req.method} ${req.path} - ${duration}ms\x1b[0m`);
    }
  });
  next();
});

// ✅ Morgan logging (production optimized)
if (config.nodeEnv !== "test" && config.nodeEnv !== "production") {
  app.use(
    morgan(
      config.nodeEnv === "production"
        ? ":method :url :status :res[content-length] - :response-time ms"
        : "dev"
    )
  );
}

// Routes
// app.use("/api/v1", routes);
app.use("", routes);

// Health check
app.get("/", (req: Request, res: Response) => {
  res.status(200).send("✅ backend is running 🚀");
});

// Proper health check endpoint
app.get("/health", (req: Request, res: Response) => {
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: config.nodeEnv,
  });
});

// ========================
// ✅ GLOBAL ERROR HANDLER
// ========================

app.use((err: any, req: Request, res: Response, next: NextFunction) => {
  if (err instanceof ApiError) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
      errors: err.errors,
      stack: config.nodeEnv === 'production' ? null : err.stack,
    });
    return;
  }

  // Handle other errors (e.g., synchronous errors or non-ApiErrors)
  const statusCode = err.statusCode || 500;
  const message = config.nodeEnv === 'production' && statusCode === 500
    ? "Internal Server Error"
    : err.message;

  console.error(`❌ [${statusCode}]`, err);

  res.status(statusCode).json({
    success: false,
    message: message || "Internal Server Error",
    stack: config.nodeEnv === 'production' ? null : err.stack,
  });
});

// ========================
// ✅ PROCESS ERROR HANDLING
// ========================

process.on("unhandledRejection", (reason) => {
  console.error("❌ Unhandled Rejection:", reason);
});

process.on("uncaughtException", (error) => {
  console.error("❌ Uncaught Exception:", error);
  process.exit(1);
});

// ========================
// ✅ START SERVER
// ========================

const startServer = async () => {
  try {
    httpServer.listen(config.port, () => {
      console.log(`🚀 Server running at http://localhost:${config.port}`);
    });
  } catch (error) {
    console.error("❌ Failed to initialize server:", error);
    process.exit(1);
  }
};

startServer();

export default app;
