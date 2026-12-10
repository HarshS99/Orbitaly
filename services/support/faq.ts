import { connectDB } from "@/lib/db";
import { User } from "@/models";

export async function isHumanAgentOnline(): Promise<boolean> {
  if (process.env.SUPPORT_AGENT_ONLINE === "true") return true;
  const db = await connectDB();
  if (!db) return false;
  const tenMinsAgo = new Date(Date.now() - 10 * 60 * 1000);
  const activeAgent = await User.exists({
    role: { $in: ["support_agent", "admin"] },
    status: "active",
    lastActiveAt: { $gte: tenMinsAgo },
  });
  return Boolean(activeAgent);
}

export interface FaqEntry {
  id: string;
  category: string;
  question: string;
  questionHi: string;
  answer: string;
  answerHi: string;
  keywords: string[];
}

export const SUPPORT_FAQS: FaqEntry[] = [
  {
    id: "faq-login",
    category: "Account & Login",
    question: "How do I reset a forgotten password or recover login access?",
    questionHi: "मैं भूला हुआ पासवर्ड कैसे रीसेट करूं?",
    answer:
      "Go to the Login page and click 'Forgot password'. Enter your registered email address to receive a time-limited reset link. If you signed up with Google OAuth, use 'Continue with Google' instead.",
    answerHi:
      "लॉगिन पेज पर जाएं और 'Forgot password' चुनें। अपना पंजीकृत ईमेल दर्ज करें। यदि आपने Google से साइन अप किया है, तो 'Continue with Google' का उपयोग करें।",
    keywords: ["login", "password", "forgot", "reset", "signup", "account", "signin", "लॉगिन", "पासवर्ड"],
  },
  {
    id: "faq-kundli",
    category: "Astrology & Kundli",
    question: "Why do I need exact birth time and birthplace for Kundli?",
    questionHi: "कुंडली के लिए सटीक जन्म समय और स्थान क्यों आवश्यक है?",
    answer:
      "Orbitly computes your Ascendant (Lagna) and house cusps from Earth's rotation and observer coordinates. Even a 10-minute shift or different city longitude can change rising degrees. Select a city from our birthplace search for accurate timezone handling.",
    answerHi:
      "ऑर्बिटली लग्न और भावों की गणना पृथ्वी के घूर्णन और अक्षांश-देशांतर के आधार पर करता है। सही समय क्षेत्र के लिए जन्म स्थान खोज से शहर चुनें।",
    keywords: ["kundli", "birth", "time", "place", "ascendant", "lagna", "chart", "astrology", "कुंडली", "जन्म"],
  },
  {
    id: "faq-news",
    category: "News Feed",
    question: "Why does the news feed sometimes show a Demo Archive banner?",
    questionHi: "समाचार फ़ीड में कभी-कभी डेमो संग्रह बैनर क्यों दिखता है?",
    answer:
      "Orbitly fetches verified summaries from permitted RSS feeds or configured News APIs. When external feeds are unreachable or rate-limited, Orbitly transparently switches to a clearly labeled Demo Archive instead of inventing live articles.",
    answerHi:
      "ऑर्बिटली सत्यापित RSS फ़ीड या न्यूज़ API से संक्षेप लाता है। बाहरी फ़ीड उपलब्ध न होने पर यह पारदर्शी रूप से डेमो संग्रह दिखाता है।",
    keywords: ["news", "feed", "rss", "demo", "articles", "categories", "refresh", "समाचार", "फ़ीड"],
  },
  {
    id: "faq-ai-vs-support",
    category: "AI & Features",
    question: "What is the difference between Orbitly AI Assistant and Orbitly Support?",
    questionHi: "ऑर्बिटली AI सहायक और ऑर्बिटली सपोर्ट में क्या अंतर है?",
    answer:
      "Orbitly AI Assistant (/assistant) explains news, translates summaries, and interprets calculated Kundli charts. Orbitly Support (bottom-right widget & /support) helps with account issues, bug reports, complaints, and support tickets.",
    answerHi:
      "ऑर्बिटली AI सहायक समाचार और कुंडली समझाता है, जबकि ऑर्बिटली सपोर्ट खाता, बग और सहायता टिकटों में मदद करता है।",
    keywords: ["assistant", "chatbot", "support", "difference", "ai", "सहायक", "सपोर्ट"],
  },
  {
    id: "faq-tts",
    category: "Accessibility & Audio",
    question: "How does Listen-to-News work and can I adjust playback speed?",
    questionHi: "समाचार सुनने की सुविधा (Listen-to-News) कैसे काम करती है?",
    answer:
      "Click the Listen button on any news card to hear the headline and 60-word summary via accessible browser speech synthesis. You can pause, resume, or adjust playback speed (0.85x, 1x, 1.25x, 1.5x).",
    answerHi:
      "किसी भी समाचार कार्ड पर 'सुनें' बटन दबाएं। आप प्ले, पॉज़ और 0.85x से 1.5x तक गति बदल सकते हैं।",
    keywords: ["listen", "audio", "speech", "tts", "voice", "speed", "सुनें"],
  },
  {
    id: "faq-billing",
    category: "Billing & Subscription",
    question: "Are Orbitly's core news, Kundli, and support features free?",
    questionHi: "क्या ऑर्बिटली के मुख्य समाचार और कुंडली फीचर्स मुफ्त हैं?",
    answer:
      "Yes! Core 60-word news briefs, free Kundli generation, daily horoscopes, AI assistance, and customer support are currently free to use. If you have a billing inquiry, please create a ticket under 'Billing & Subscription'.",
    answerHi:
      "हाँ, 60-शब्द समाचार, मुफ्त कुंडली, दैनिक राशिफल और ग्राहक सहायता वर्तमान में नि:शुल्क हैं।",
    keywords: ["billing", "subscription", "price", "free", "payment", "refund", "plan", "शुल्क", "बिलिंग"],
  },
  {
    id: "faq-ticket",
    category: "Support Tickets",
    question: "How do I create, track, or reopen a support ticket?",
    questionHi: "मैं सहायता टिकट कैसे बनाऊं, ट्रैक करूं या पुनः खोलूं?",
    answer:
      "Use the 'Create Support Ticket' tab on /support or click 'Create Ticket' inside this support chat. Each ticket receives a unique ORB-XXXXXX ID. You can track status updates, reply to agents, and reopen Resolved or Closed tickets from My Tickets.",
    answerHi:
      "/support पर जाकर या चैट में 'टिकट बनाएं' चुनकर आप ORB-XXXXXX आईडी वाला टिकट बना सकते हैं और उसकी स्थिति देख सकते हैं।",
    keywords: ["ticket", "status", "reopen", "escalate", "human", "agent", "complaint", "bug", "टिकट", "शिकायत"],
  },
];

export function matchFaqs(query: string): FaqEntry[] {
  const q = query.toLowerCase();
  return SUPPORT_FAQS.filter(
    (f) =>
      f.keywords.some((k) => q.includes(k)) ||
      f.question.toLowerCase().includes(q) ||
      f.category.toLowerCase().includes(q)
  );
}
