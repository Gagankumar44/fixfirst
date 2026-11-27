import express, {
  type NextFunction,
  type Request,
  type Response,
} from "express";
import cors from "cors";
import { createChatRouter } from "./routes/chat.js";
import {
  DiagnosticError,
  GeminiDiagnosticEngine,
  type DiagnosticEngine,
} from "./services/geminiDiagnostic.js";

export interface AppOptions {
  diagnosticEngine?: DiagnosticEngine;
}

export function createApp(options: AppOptions = {}) {
  const app = express();
  const engine = options.diagnosticEngine ?? new GeminiDiagnosticEngine();

  app.use(cors());
  app.use(express.json({ limit: "256kb" }));

  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({
      ok: true,
      aiConfigured: engine.isConfigured(),
      provider: "gemini",
      model: engine.getModel(),
    });
  });

  app.use("/api", createChatRouter(engine));

  app.use("/api", (_req: Request, res: Response) => {
    res.status(404).json({
      error: "NOT_FOUND",
      message: "API endpoint not found.",
    });
  });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof DiagnosticError) {
      res.status(err.statusCode).json({
        error: err.code,
        message: err.message,
      });
      return;
    }

    const bodyErr = err as { status?: number; type?: string };
    if (bodyErr?.type === "entity.parse.failed" || bodyErr?.status === 400) {
      res.status(400).json({
        error: "BAD_JSON",
        message: "Invalid request format.",
      });
      return;
    }

    console.error("Unhandled FixFirst server error:", err);
    res.status(500).json({
      error: "INTERNAL_ERROR",
      message: "I'm having trouble connecting right now. Please try again.",
    });
  });

  return app;
}
