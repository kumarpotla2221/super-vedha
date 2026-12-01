import express from "express";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { timingSafeEqual } from "node:crypto";
import { z, ZodError } from "zod";
import {
  chatRequestSchema,
  contextSchema,
  speechRequestSchema,
} from "@vedha/shared";
import type { AIProvider } from "./services/gemini.js";
export function createApp(options: {
  provider?: AIProvider;
  accessToken: string;
  origins?: string[];
  rateLimit?: number;
}) {
  const app = express();
  app.disable("x-powered-by");
  app.use(helmet());
  app.use(
    cors({
      origin(origin, done) {
        done(null, !origin || (options.origins ?? []).includes(origin));
      },
    }),
  );
  app.use(express.json({ limit: "12mb" }));
  app.get("/health", (_req, res) =>
    res.json({
      status: "ok",
      aiConfigured: !!options.provider,
      pairingConfigured: !!options.accessToken,
    }),
  );
  app.use(
    "/api",
    rateLimit({
      windowMs: 60000,
      limit: options.rateLimit ?? 30,
      standardHeaders: "draft-8",
      legacyHeaders: false,
      message: {
        error: "Too many requests. Please wait a minute.",
        code: "RATE_LIMIT",
      },
    }),
  );
  app.use("/api", (req, res, next) => {
    if (!options.accessToken) {
      res.status(503).json({
        error: "Set BACKEND_ACCESS_TOKEN on your backend before pairing.",
        code: "NOT_CONFIGURED",
      });
      return;
    }
    const actual = Buffer.from(
      req.headers.authorization?.replace(/^Bearer /, "") ?? "",
    );
    const expected = Buffer.from(options.accessToken);
    if (
      actual.length !== expected.length ||
      !timingSafeEqual(actual, expected)
    ) {
      res.status(401).json({
        error: "Pair this device in Connection settings.",
        code: "UNAUTHORIZED",
      });
      return;
    }
    if (req.path === "/pair") {
      res.json({ ready: !!options.provider });
      return;
    }
    if (!options.provider) {
      res.status(503).json({
        error:
          "Add GEMINI_API_KEY to backend/.env, then restart the backend. Offline lessons are available.",
        code: "NOT_CONFIGURED",
      });
      return;
    }
    next();
  });
  app.post("/api/speech", async (req, res) =>
    res.json(
      await options.provider!.speech(speechRequestSchema.parse(req.body)),
    ),
  );
  app.post("/api/lesson", async (req, res) =>
    res.json(await options.provider!.lesson(contextSchema.parse(req.body))),
  );
  app.post("/api/chat", async (req, res) =>
    res.json(await options.provider!.chat(chatRequestSchema.parse(req.body))),
  );
  app.post("/api/summary", async (req, res) =>
    res.json(
      await options.provider!.summary(chatRequestSchema.parse(req.body)),
    ),
  );
  app.post("/api/translate", async (req, res) => {
    const input = contextSchema
      .extend({ text: z.string().trim().min(1).max(4000) })
      .parse(req.body);
    res.json(await options.provider!.translate(input.text, input));
  });
  app.post("/api/transcribe", async (req, res) => {
    const input = z
      .object({
        data: z
          .string()
          .min(4)
          .max(10_000_000)
          .regex(/^[A-Za-z0-9+/]*={0,2}$/),
        mimeType: z.enum([
          "audio/mp4",
          "audio/m4a",
          "audio/aac",
          "audio/wav",
          "audio/webm",
          "audio/ogg",
        ]),
      })
      .parse(req.body);
    res.json({
      transcript: await options.provider!.transcribe(
        input.data,
        input.mimeType,
      ),
    });
  });
  app.post("/api/live-token", async (req, res) =>
    res.json(await options.provider!.live(contextSchema.parse(req.body))),
  );
  app.use(
    (
      error: unknown,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction,
    ) => {
      if (error instanceof ZodError) {
        res.status(400).json({
          error: "Some request fields are invalid.",
          code: "VALIDATION",
        });
        return;
      }
      const e = error as { status?: number; message?: string; type?: string };
      if (e.type === "entity.too.large") {
        res.status(413).json({
          error: "Recording is too large. Record a shorter answer.",
          code: "TOO_LARGE",
        });
        return;
      }
      if (e instanceof SyntaxError) {
        res
          .status(400)
          .json({ error: "Invalid JSON request.", code: "VALIDATION" });
        return;
      }
      const status = e.status === 429 ? 429 : e.status === 502 ? 502 : 503;
      const message =
        status === 429
          ? "AI quota is temporarily exhausted. Wait and retry, or use offline lessons."
          : status === 502
            ? "The AI response could not be validated. Please retry."
            : "The AI service is unavailable. Check the backend model, API key, region, and network, then retry.";
      res.status(status).json({
        error: message,
        code: status === 429 ? "QUOTA_EXCEEDED" : "AI_UNAVAILABLE",
      });
    },
  );
  return app;
}
