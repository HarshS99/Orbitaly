import { describe, it, expect } from "vitest";
import { truncateWords, sanitizeText, escapeRegex } from "@/lib/utils";
import { hasRole, validateAttachmentDataUrl } from "@/lib/security";
import { classifyCategory, DEMO_FALLBACK_ARTICLES } from "@/services/news-provider";
import { matchFaqs } from "@/services/support/faq";
import { getConfiguredLLMProvider } from "@/services/llm";
import { getSafeRedirectPath } from "@/lib/auth-navigation";

describe("Orbitly Core Utilities, Security & Content Rules", () => {
  it("enforces ~60 word editorial summary truncation", () => {
    const longText = Array.from({ length: 100 }, (_, i) => `word${i}`).join(" ");
    const truncated = truncateWords(longText, 60);
    expect(truncated.split(/\s+/).length).toBe(60);
    expect(truncated.endsWith("...")).toBe(true);
  });

  it("sanitizes unsafe angle brackets and escapes regex", () => {
    expect(sanitizeText("<script>alert(1)</script>hello")).toBe("scriptalert(1)/scripthello");
    expect(escapeRegex("a+b?")).toBe("a\\+b\\?");
  });

  it("enforces RBAC role hierarchy properly", () => {
    expect(hasRole("user", ["admin"])).toBe(false);
    expect(hasRole("support_agent", ["support_agent", "admin"])).toBe(true);
    expect(hasRole("admin", ["content_manager"])).toBe(true);
    expect(hasRole(undefined, ["user"])).toBe(false);
  });

  it("allows only local paths as post-login redirects", () => {
    expect(getSafeRedirectPath("/profile?tab=security")).toBe("/profile?tab=security");
    expect(getSafeRedirectPath(null)).toBe("/");
    expect(getSafeRedirectPath("//example.com/phishing")).toBe("/");
    expect(getSafeRedirectPath("https://example.com/phishing")).toBe("/");
    expect(getSafeRedirectPath("/\nhttps://example.com")).toBe("/");
  });

  it("validates support image attachments strictly", () => {
    expect(validateAttachmentDataUrl("").valid).toBe(true);
    expect(validateAttachmentDataUrl("data:text/html;base64,PHNjcmlwdD4=").valid).toBe(false);
    expect(validateAttachmentDataUrl("data:image/png;base64,iVBORw0KGgo=").valid).toBe(true);
  });

  it("classifies news categories and marks demo fallback items explicitly", () => {
    expect(classifyCategory("ISRO launches new Earth satellite from Sriharikota", "World")).toBe(
      "India"
    );
    expect(DEMO_FALLBACK_ARTICLES.every((a) => a.isDemoFallback === true)).toBe(true);
  });

  it("matches relevant customer support FAQs", () => {
    const matches = matchFaqs("forgot my password");
    expect(matches.length).toBeGreaterThan(0);
    expect(matches[0].category).toBe("Account & Login");
  });

  it("supports Groq as an active LLM provider when GROQ_API_KEY is set", () => {
    const prevProvider = process.env.AI_PROVIDER;
    const prevGroq = process.env.GROQ_API_KEY;
    process.env.AI_PROVIDER = "groq";
    process.env.GROQ_API_KEY = "gsk_test_dummy_key";
    expect(getConfiguredLLMProvider()).toBe("groq");
    process.env.AI_PROVIDER = prevProvider;
    process.env.GROQ_API_KEY = prevGroq;
  });
});
