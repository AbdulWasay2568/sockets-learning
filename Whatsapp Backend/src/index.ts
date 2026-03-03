import express, { Express, Request, Response, NextFunction } from "express";
import cors from "cors";
import dotenv from "dotenv";
import { createServer } from "http";
import morgan from "morgan";

// Load environment variables
dotenv.config();

// Validate required environment variables
const requiredEnvVars = ["JWT_SECRET", "DATABASE_URL"];
for (const envVar of requiredEnvVars) {
  if (!process.env[envVar]) {
    console.error(`❌ FATAL: Missing required environment variable: ${envVar}`);
    process.exit(1);
  }
}

// Import Socket.io initialization
import { initSocket } from "./socket";

// Import routes
import {
  authRouter,
  userRouter,
  chatRouter,
} from "./api/routes";

const app: Express = express();
const httpServer = createServer(app);

// Initialize Socket.io
initSocket(httpServer);
console.log("✅ Socket.io initialized");

// ========================
// ✅ MIDDLEWARES
// ========================

// CORS (restrict in production)
app.use(
  cors({
    origin: process.env.CLIENT_URL || "*",
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    credentials: true,
  })
);

// Body parsers
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

// ✅ Morgan logging (production optimized)
if (process.env.NODE_ENV !== "test") {
  app.use(
    morgan(
      process.env.NODE_ENV === "production"
        ? ":method :url :status :res[content-length] - :response-time ms"
        : "dev"
    )
  );
}

// ========================
// ✅ ROUTES
// ========================

app.use("/auth", authRouter);
app.use("/user", userRouter);
app.use("/chat", chatRouter);

// Health check
app.get("/", (req: Request, res: Response) => {
  res.status(200).send("Backend is running 🚀");
});

// ========================
// ✅ GLOBAL ERROR HANDLER
// ========================

app.use(
  (error: any, req: Request, res: Response, next: NextFunction) => {
    const statusCode = error.statusCode || 500;
    const message =
      process.env.NODE_ENV === "production"
        ? "Internal server error"
        : error.message;

    console.error(`❌ [${statusCode}]`, error);

    res.status(statusCode).json({
      success: false,
      error: message,
    });
  }
);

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

const PORT = process.env.PORT || 3000;

httpServer.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});

export default app;