import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === "production";
const AI_TIMEOUT_MS = 12000;
const MAX_RAW_TEXT_CHARS = 12000;

function readEnvKey(...names: string[]): string | null {
  for (const name of names) {
    const val = (process.env[name] || "").trim();
    if (
      val &&
      val !== "MY_GEMINI_API_KEY" &&
      val !== "MY_GROQ_API_KEY" &&
      val !== "your_api_key_here"
    ) {
      return val;
    }
  }
  return null;
}

function getTodayIsoServer(): string {
  const now = new Date();
  const y = String(now.getFullYear()).padStart(4, "0");
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function buildSystemInstruction(todayIso: string): string {
  const [yearStr, monthStr] = todayIso.split("-");
  const currentYear = Number(yearStr) || new Date().getFullYear();
  const nextYear = currentYear + 1;

  return [
    "You are BriefReady, a strict anti-hallucination project brief analyzer for freelancers and agencies.",
    "Extract ONLY information explicitly present in the client's raw message. NEVER invent, assume, or fabricate unstated requirements, pages, features, budgets, or dates.",
    `Today's reference date is ${todayIso} (year ${currentYear}, month ${monthStr}).`,
    "DATE ROLLOVER RULES:",
    `- If the message mentions a month-and-day without an explicit year and that month is earlier in the calendar year than month ${monthStr}, roll the year forward to ${nextYear} (for example, '15th jan' or '15jan' in Dec ${currentYear} -> '${nextYear}-01-15').`,
    `- If the message mentions a day earlier within the CURRENT month (${currentYear}-${monthStr}) without an explicit year, keep it in ${currentYear} (for example, '1st dec' on Dec 8 -> '${currentYear}-12-01').`,
    "- If the message includes an explicit 4-digit year (e.g. '15 jan 2025'), keep that exact year.",
    "- Support abbreviated months, no-space dates ('12dec', '12thdec', 'dec12'), slash/hyphen dates ('15/12', '15-dec'), and relative terms ('today', 'eod', 'tomorrow', 'tmrw', 'this friday', 'next fri').",
    "- If no date or relative day is mentioned, set detectedDeadline to null.",
    "VERBATIM QUOTE RULES (CRITICAL FOR INLINE HIGHLIGHTS):",
    "- Every item in `confirmed` MUST include `quote`: an EXACT verbatim substring copied directly from the client's message (used for green highlights).",
    "- Every item in `unclear` MUST include `quote`: an EXACT verbatim substring copied directly from the client's message (used for amber highlights), flagging subjective, vague, rush, or scope-trap phrasing (e.g. 'modern', 'clean', 'simple', 'ASAP', 'urgent', 'jaldi', 'like Zomato', 'basic SEO', relative dates).",
    "- Use `\"To be confirmed\"` for any field in `draftFields` that is NOT explicitly stated in the message.",
    "- For `budgetNumber`, return the numeric target budget or negotiated price amount (e.g., 15000 for 'budget is 15k', 20000 for 'can you adjust to ₹20,000', 18000 for 'thoda kam karke 18k mein ho jayega?', 25000 for 'adjust the price to 25k') whenever a budget figure or price-adjustment target is stated, and record the verbatim quote under `Budget` in `confirmed`; otherwise null.",
    "- If post-launch maintenance, support, or AMC duration is mentioned (across English, Hinglish like '6 mahine ka support' / '1 saal', and Bengali like '2 maser support' / '1 bochor'), convert years to months (1 year = 12), set \`maintenanceMonths\` to that integer (0-60), and include a \`Maintenance / Support\` item in \`confirmed\` with the exact verbatim quote; otherwise set \`maintenanceMonths\` to null.",
    "- Include 3 to 5 polite, concise, high-impact clarification questions in \`questions\` targeting the biggest missing or unclear gaps.",
    "- Return STRICT JSON matching the requested schema with no markdown code fences or commentary."
  ].join("\n");
}

const GEMINI_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    confirmed: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          label: { type: Type.STRING },
          value: { type: Type.STRING },
          quote: { type: Type.STRING }
        },
        required: ["label", "value", "quote"]
      }
    },
    unclear: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          term: { type: Type.STRING },
          quote: { type: Type.STRING },
          note: { type: Type.STRING }
        },
        required: ["term", "quote", "note"]
      }
    },
    missing: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          item: { type: Type.STRING },
          reason: { type: Type.STRING }
        },
        required: ["item", "reason"]
      }
    },
    draftFields: {
      type: Type.OBJECT,
      properties: {
        projectType: { type: Type.STRING },
        scopePages: { type: Type.STRING },
        coreFeatures: { type: Type.STRING },
        contentOwner: { type: Type.STRING },
        targetDeadline: { type: Type.STRING },
        budget: { type: Type.STRING },
        definitionOfDone: { type: Type.STRING }
      },
      required: [
        "projectType",
        "scopePages",
        "coreFeatures",
        "contentOwner",
        "targetDeadline",
        "budget",
        "definitionOfDone"
      ]
    },
    deliverables: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          text: { type: Type.STRING }
        },
        required: ["text"]
      }
    },
    questions: {
      type: Type.ARRAY,
      items: { type: Type.STRING }
    },
    budgetNumber: {
      type: Type.NUMBER,
      nullable: true
    },
    maintenanceMonths: {
      type: Type.NUMBER,
      nullable: true
    },
    detectedDeadline: {
      type: Type.OBJECT,
      nullable: true,
      properties: {
        isoDate: { type: Type.STRING },
        rawPhrase: { type: Type.STRING },
        isRelative: { type: Type.BOOLEAN }
      },
      required: ["isoDate", "rawPhrase", "isRelative"]
    }
  },
  required: [
    "confirmed",
    "unclear",
    "missing",
    "draftFields",
    "deliverables",
    "questions",
    "budgetNumber",
    "maintenanceMonths",
    "detectedDeadline"
  ]
};

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

async function analyzeWithGemini(
  apiKey: string,
  rawText: string,
  todayIso: string
): Promise<Record<string, unknown>> {
  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build"
      }
    }
  });

  const models = ["gemini-3.5-flash-lite", "gemini-4-hydrogen"];
  let lastErr: unknown = null;

  for (const model of models) {
    try {
      const response = await withTimeout(
        ai.models.generateContent({
          model,
          contents: `Analyze this client message and extract the BriefReady JSON:\n\n"""${rawText}"""`,
          config: {
            systemInstruction: buildSystemInstruction(todayIso),
            responseMimeType: "application/json",
            responseSchema: GEMINI_RESPONSE_SCHEMA
          }
        }),
        AI_TIMEOUT_MS,
        `Gemini generateContent (${model})`
      );

      const text = (response.text ?? "").trim();
      if (!text) {
        throw new Error(`Empty response from Gemini (${model})`);
      }
      return JSON.parse(text) as Record<string, unknown>;
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      if (!/404|NOT_FOUND/i.test(msg)) {
        throw err;
      }
    }
  }

  throw lastErr instanceof Error ? lastErr : new Error("Gemini analysis failed");
}

async function analyzeWithGroq(
  apiKey: string,
  rawText: string,
  todayIso: string
): Promise<Record<string, unknown>> {
  const schemaHint = JSON.stringify({
    confirmed: [{ label: "string", value: "string", quote: "exact substring from message" }],
    unclear: [{ term: "string", quote: "exact substring from message", note: "string" }],
    missing: [{ item: "string", reason: "string" }],
    draftFields: {
      projectType: "string or 'To be confirmed'",
      scopePages: "string or 'To be confirmed'",
      coreFeatures: "string or 'To be confirmed'",
      contentOwner: "string or 'To be confirmed'",
      targetDeadline: "string or 'To be confirmed'",
      budget: "string or 'To be confirmed'",
      definitionOfDone: "string or 'To be confirmed'"
    },
    deliverables: [{ text: "string" }],
    questions: ["string"],
    budgetNumber: null,
    maintenanceMonths: null,
    detectedDeadline: {
      isoDate: "YYYY-MM-DD",
      rawPhrase: "exact phrase from message",
      isRelative: false
    }
  });

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), AI_TIMEOUT_MS);

  try {
    const models = ["openai/gpt-oss-120b", "openai/gpt-oss-20b"];
    let lastError: Error | null = null;

    for (const model of models) {
      const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`
        },
        signal: controller.signal,
        body: JSON.stringify({
          model,
          response_format: { type: "json_object" },
          temperature: 0.1,
          messages: [
            {
              role: "system",
              content: `${buildSystemInstruction(todayIso)}\n\nOutput JSON shape (set detectedDeadline to null if absent):\n${schemaHint}`
            },
            {
              role: "user",
              content: `Analyze this client message:\n\n"""${rawText}"""`
            }
          ]
        })
      });

      if (!res.ok) {
        const errBody = await res.text().catch(() => "");
        lastError = new Error(
          `Groq HTTP ${res.status} (${model})${errBody ? `: ${errBody.slice(0, 180)}` : ""}`
        );
        if (res.status === 404) {
          continue;
        }
        throw lastError;
      }

      const payload = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const content = payload.choices?.[0]?.message?.content?.trim() ?? "";
      if (!content) {
        throw new Error(`Empty response from Groq (${model})`);
      }
      return JSON.parse(content) as Record<string, unknown>;
    }

    throw lastError || new Error("Groq analysis failed");
  } finally {
    clearTimeout(timer);
  }
}

const AUDIO_TIMEOUT_MS = 30000;
const ALLOWED_AUDIO_EXTS = new Set(["mp3", "wav", "m4a", "ogg", "webm"]);

function resolveAudioFilename(rawName: unknown, contentType: string): {
  filename: string;
  mimeType: string;
} | null {
  const cleanedName =
    typeof rawName === "string"
      ? path.basename(rawName.trim()).replace(/[^a-zA-Z0-9._-]/g, "_")
      : "";
  const extMatch = cleanedName.toLowerCase().match(/\.([a-z0-9]+)$/);
  if (extMatch && ALLOWED_AUDIO_EXTS.has(extMatch[1])) {
    const ext = extMatch[1];
    const mimeMap: Record<string, string> = {
      mp3: "audio/mpeg",
      wav: "audio/wav",
      m4a: "audio/mp4",
      ogg: "audio/ogg",
      webm: "audio/webm"
    };
    return {
      filename: cleanedName,
      mimeType: contentType && contentType.startsWith("audio/") ? contentType : mimeMap[ext]
    };
  }

  const lowerType = (contentType || "").toLowerCase();
  if (lowerType.includes("mpeg") || lowerType.includes("mp3")) {
    return { filename: "audio.mp3", mimeType: "audio/mpeg" };
  }
  if (lowerType.includes("wav")) {
    return { filename: "audio.wav", mimeType: "audio/wav" };
  }
  if (lowerType.includes("mp4") || lowerType.includes("m4a")) {
    return { filename: "audio.m4a", mimeType: "audio/mp4" };
  }
  if (lowerType.includes("ogg")) {
    return { filename: "audio.ogg", mimeType: "audio/ogg" };
  }
  if (lowerType.includes("webm")) {
    return { filename: "audio.webm", mimeType: "audio/webm" };
  }
  return null;
}

async function transcribeWithGroqWhisper(
  apiKey: string,
  audioBuffer: Buffer,
  filename: string,
  mimeType: string
): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), AUDIO_TIMEOUT_MS);

  try {
    const formData = new FormData();
    const audioBytes = new Uint8Array(audioBuffer);
    const blob = new Blob([audioBytes], { type: mimeType });
    formData.append("file", blob, filename);
    formData.append("model", "whisper-large-v3");
    formData.append("response_format", "json");
    // Language intentionally omitted so Whisper auto-detects English, Hindi/Hinglish, and Bengali-English

    const res = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`
      },
      body: formData,
      signal: controller.signal
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => "");
      throw new Error(`Groq Whisper HTTP ${res.status}${errBody ? `: ${errBody.slice(0, 180)}` : ""}`);
    }

    const payload = (await res.json()) as { text?: string };
    const text = typeof payload.text === "string" ? payload.text.trim() : "";
    if (!text) {
      throw new Error("Groq Whisper returned an empty transcript");
    }
    return text;
  } finally {
    clearTimeout(timer);
  }
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: "64kb" }));

  app.get("/api/capabilities", (_req, res) => {
    const groqKey = readEnvKey("GROQ_API_KEY", "VITE_GROQ_API_KEY");
    res.json({
      groqWhisper: Boolean(groqKey)
    });
  });

  app.post(
    "/api/transcribe",
    express.raw({ type: "*/*", limit: "25mb" }),
    async (req, res) => {
      const groqKey = readEnvKey("GROQ_API_KEY", "VITE_GROQ_API_KEY");
      if (!groqKey) {
        res.status(503).json({
          fallback: true,
          reason: "no_groq_key",
          error: "GROQ_API_KEY is not configured."
        });
        return;
      }

      const audioBuffer = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
      if (audioBuffer.length === 0) {
        res.status(400).json({ error: "No audio data received." });
        return;
      }

      const rawName = req.header("x-audio-filename");
      const contentType = req.header("content-type") || "";
      const resolved = resolveAudioFilename(rawName, contentType);
      if (!resolved) {
        res.status(415).json({
          error: "Unsupported audio format. Please use .mp3, .wav, .m4a, .ogg, or .webm."
        });
        return;
      }

      try {
        const text = await transcribeWithGroqWhisper(
          groqKey,
          audioBuffer,
          resolved.filename,
          resolved.mimeType
        );
        res.json({
          provider: "groq-whisper",
          text
        });
      } catch (err) {
        console.warn(
          "Groq Whisper transcription failed:",
          err instanceof Error ? err.message : err
        );
        res.status(502).json({
          fallback: true,
          reason: "groq_whisper_error",
          error: err instanceof Error ? err.message : "Audio transcription failed."
        });
      }
    }
  );

  app.post("/api/analyze", async (req, res) => {
    const body = req.body as { rawText?: unknown; todayIso?: unknown } | undefined;
    const rawText = typeof body?.rawText === "string" ? body.rawText.trim() : "";

    if (!rawText) {
      res.status(400).json({ error: "rawText is required", fallback: true });
      return;
    }

    if (rawText.length > MAX_RAW_TEXT_CHARS) {
      res.status(413).json({ error: "rawText exceeds maximum length", fallback: true });
      return;
    }

    const todayIso =
      typeof body?.todayIso === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.todayIso)
        ? body.todayIso
        : getTodayIsoServer();

    const geminiKey = readEnvKey("GEMINI_API_KEY", "VITE_GEMINI_API_KEY");
    const groqKey = readEnvKey("GROQ_API_KEY", "VITE_GROQ_API_KEY");

    if (!geminiKey && !groqKey) {
      res.status(503).json({ fallback: true, reason: "no_api_key" });
      return;
    }

    if (geminiKey) {
      try {
        const parsed = await analyzeWithGemini(geminiKey, rawText, todayIso);
        res.json({ provider: "gemini", data: parsed });
        return;
      } catch (err) {
        console.warn("Gemini analysis failed:", err instanceof Error ? err.message : err);
        if (!groqKey) {
          res.status(502).json({ fallback: true, reason: "gemini_error" });
          return;
        }
      }
    }

    if (groqKey) {
      try {
        const parsed = await analyzeWithGroq(groqKey, rawText, todayIso);
        res.json({ provider: "groq", data: parsed });
        return;
      } catch (err) {
        console.warn("Groq analysis failed:", err instanceof Error ? err.message : err);
        res.status(502).json({ fallback: true, reason: "groq_error" });
        return;
      }
    }

    res.status(503).json({ fallback: true, reason: "no_api_key" });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.use((_req, res) => {
      const indexFile = path.join(distDir, "index.html");
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send("Not found");
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`BriefReady server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start BriefReady server:", err);
  process.exit(1);
});
