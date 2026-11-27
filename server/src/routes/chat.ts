import { Router, type Request, type Response } from "express";
import { ChatRequestSchema } from "../../../shared/types.js";
import type { DiagnosticEngine } from "../services/geminiDiagnostic.js";

export function createChatRouter(engine: DiagnosticEngine): Router {
  const router = Router();

  router.post("/chat", async (req: Request, res: Response) => {
    const parsed = ChatRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      res.status(400).json({
        error: "INVALID_REQUEST",
        message:
          firstIssue?.message ??
          "Please describe your technical issue before sending.",
      });
      return;
    }

    const aiResponse = await engine.generateTurn(parsed.data);
    res.status(200).json(aiResponse);
  });

  return router;
}
