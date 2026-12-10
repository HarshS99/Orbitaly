import { GoogleGenAI } from "@google/genai";
import OpenAI from "openai";

export type LLMProviderName = "gemini" | "openai" | "groq" | "fallback";

export interface LLMMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface LLMCompletionResult {
  content: string;
  provider: LLMProviderName;
  model: string;
  tokensUsed: number;
  isDemoFallback: boolean;
}

export function getConfiguredLLMProvider(): LLMProviderName {
  const preferred = (process.env.AI_PROVIDER || "").toLowerCase();
  const hasGemini = Boolean(process.env.GEMINI_API_KEY?.trim());
  const hasOpenAI = Boolean(process.env.OPENAI_API_KEY?.trim());
  const hasGroq = Boolean(process.env.GROQ_API_KEY?.trim());

  if (preferred === "groq" && hasGroq) return "groq";
  if (preferred === "openai" && hasOpenAI) return "openai";
  if (preferred === "gemini" && hasGemini) return "gemini";

  if (hasGroq) return "groq";
  if (hasGemini) return "gemini";
  if (hasOpenAI) return "openai";
  return "fallback";
}

function getOpenAICompatibleModels(provider: "openai" | "groq"): {
  apiKey: string;
  baseURL?: string;
  models: string[];
} {
  if (provider === "groq") {
    const primary = process.env.GROQ_MODEL?.trim() || "openai/gpt-oss-20b";
    const candidates = Array.from(
      new Set([primary, "openai/gpt-oss-20b", "openai/gpt-oss-120b"])
    );
    return {
      apiKey: process.env.GROQ_API_KEY?.trim() || "",
      baseURL: "https://api.groq.com/openai/v1",
      models: candidates,
    };
  }
  return {
    apiKey: process.env.OPENAI_API_KEY?.trim() || "",
    baseURL: undefined,
    models: [process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini"],
  };
}

export async function generateLLMCompletion(params: {
  systemPrompt: string;
  messages: Array<{ role: "user" | "assistant"; content: string }>;
  temperature?: number;
  maxTokens?: number;
  fallbackText?: string;
}): Promise<LLMCompletionResult> {
  const provider = getConfiguredLLMProvider();
  const temperature = params.temperature ?? 0.4;
  const maxTokens = params.maxTokens ?? 900;

  if (provider === "gemini" && process.env.GEMINI_API_KEY) {
    try {
      const modelName = process.env.GEMINI_MODEL || "gemini-2.5-flash";
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY.trim() });
      const contents = params.messages.map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }],
      }));
      const res = await ai.models.generateContent({
        model: modelName,
        contents,
        config: {
          systemInstruction: params.systemPrompt,
          temperature,
          maxOutputTokens: maxTokens,
        },
      });
      const text = res.text?.trim() || "";
      if (text) {
        return {
          content: text,
          provider: "gemini",
          model: modelName,
          tokensUsed:
            res.usageMetadata?.totalTokenCount ??
            Math.ceil((params.systemPrompt.length + text.length) / 4),
          isDemoFallback: false,
        };
      }
    } catch (err) {
      console.error("[Orbitly LLM] Gemini error:", err instanceof Error ? err.message : err);
    }
  }

  if (provider === "openai" || provider === "groq") {
    const cfg = getOpenAICompatibleModels(provider);
    if (cfg.apiKey) {
      const client = new OpenAI({
        apiKey: cfg.apiKey,
        ...(cfg.baseURL ? { baseURL: cfg.baseURL } : {}),
      });
      for (const model of cfg.models) {
        try {
          const res = await client.chat.completions.create({
            model,
            temperature,
            max_tokens: maxTokens,
            messages: [
              { role: "system", content: params.systemPrompt },
              ...params.messages.map((m) => ({
                role: m.role as "user" | "assistant",
                content: m.content,
              })),
            ],
          });
          const text = res.choices[0]?.message?.content?.trim() || "";
          if (text) {
            return {
              content: text,
              provider,
              model,
              tokensUsed: res.usage?.total_tokens ?? Math.ceil(text.length / 4),
              isDemoFallback: false,
            };
          }
        } catch (err) {
          const status = (err as { status?: number })?.status;
          console.error(
            `[Orbitly LLM] ${provider} (${model}) error:`,
            err instanceof Error ? err.message : err
          );
          if (status !== 404) break;
        }
      }
    }
  }

  const fallback =
    params.fallbackText ||
    "AI API credentials (GROQ_API_KEY / GEMINI_API_KEY / OPENAI_API_KEY) are not configured on the server, so Orbitly is running in transparent local fallback mode.";

  return {
    content: fallback,
    provider: "fallback",
    model: "local-grounded-fallback",
    tokensUsed: 0,
    isDemoFallback: true,
  };
}

export async function createLLMTextStream(params: {
  systemPrompt: string;
  messages: Array<{ role: "user" | "assistant"; content: string }>;
  fallbackText: string;
}): Promise<{
  stream: ReadableStream<Uint8Array>;
  provider: LLMProviderName;
  isDemoFallback: boolean;
}> {
  const provider = getConfiguredLLMProvider();
  const encoder = new TextEncoder();

  if (provider === "gemini" && process.env.GEMINI_API_KEY) {
    try {
      const modelName = process.env.GEMINI_MODEL || "gemini-2.5-flash";
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY.trim() });
      const contents = params.messages.map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }],
      }));

      const responseStream = await ai.models.generateContentStream({
        model: modelName,
        contents,
        config: {
          systemInstruction: params.systemPrompt,
          temperature: 0.4,
          maxOutputTokens: 1000,
        },
      });

      const stream = new ReadableStream<Uint8Array>({
        async start(controller) {
          try {
            for await (const chunk of responseStream) {
              const text = chunk.text;
              if (text) controller.enqueue(encoder.encode(text));
            }
            controller.close();
          } catch (err) {
            controller.error(err);
          }
        },
      });
      return { stream, provider: "gemini", isDemoFallback: false };
    } catch (err) {
      console.error("[Orbitly LLM] Gemini stream fallback:", err);
    }
  }

  if (provider === "openai" || provider === "groq") {
    const cfg = getOpenAICompatibleModels(provider);
    if (cfg.apiKey) {
      const client = new OpenAI({
        apiKey: cfg.apiKey,
        ...(cfg.baseURL ? { baseURL: cfg.baseURL } : {}),
      });
      for (const model of cfg.models) {
        try {
          const completion = await client.chat.completions.create({
            model,
            stream: true,
            temperature: 0.4,
            max_tokens: 1000,
            messages: [
              { role: "system", content: params.systemPrompt },
              ...params.messages.map((m) => ({
                role: m.role as "user" | "assistant",
                content: m.content,
              })),
            ],
          });

          const stream = new ReadableStream<Uint8Array>({
            async start(controller) {
              try {
                for await (const part of completion) {
                  const delta = part.choices[0]?.delta?.content;
                  if (delta) controller.enqueue(encoder.encode(delta));
                }
                controller.close();
              } catch (err) {
                controller.error(err);
              }
            },
          });
          return { stream, provider, isDemoFallback: false };
        } catch (err) {
          const status = (err as { status?: number })?.status;
          console.error(`[Orbitly LLM] ${provider} (${model}) stream fallback:`, err);
          if (status !== 404) break;
        }
      }
    }
  }

  // Deterministic chunked stream when no API key is configured
  const words = params.fallbackText.split(" ");
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      for (let i = 0; i < words.length; i += 4) {
        const chunk = (i === 0 ? "" : " ") + words.slice(i, i + 4).join(" ");
        controller.enqueue(encoder.encode(chunk));
        await new Promise((r) => setTimeout(r, 15));
      }
      controller.close();
    },
  });
  return { stream, provider: "fallback", isDemoFallback: true };
}
