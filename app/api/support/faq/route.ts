import { NextResponse } from "next/server";
import { SUPPORT_FAQS, isHumanAgentOnline } from "@/services/support/faq";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim().toLowerCase();

  const faqs = q
    ? SUPPORT_FAQS.filter(
        (f) =>
          f.question.toLowerCase().includes(q) ||
          f.answer.toLowerCase().includes(q) ||
          f.questionHi.includes(q) ||
          f.keywords.some((k) => k.includes(q))
      )
    : SUPPORT_FAQS;

  const humanAgentOnline = await isHumanAgentOnline();

  return NextResponse.json({
    faqs,
    humanAgentOnline,
  });
}
