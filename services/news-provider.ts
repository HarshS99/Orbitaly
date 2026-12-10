import { XMLParser } from "fast-xml-parser";
import crypto from "crypto";
import { connectDB } from "@/lib/db";
import { NewsArticle } from "@/models";
import { NEWS_CATEGORIES, type NewsCategory } from "@/config/site";
import { truncateWords } from "@/lib/utils";

export interface NormalizedNewsItem {
  externalId: string;
  slug: string;
  headline: string;
  headlineHi?: string;
  summary: string;
  summaryHi?: string;
  keyPoints: string[];
  category: NewsCategory;
  sourceName: string;
  sourceUrl: string;
  imageUrl?: string;
  publishedAt: string;
  isTrending: boolean;
  isBreaking: boolean;
  isDemoFallback: boolean;
}

export interface NewsProvider {
  name: string;
  fetchLatest(category?: NewsCategory): Promise<{
    items: NormalizedNewsItem[];
    isLive: boolean;
    providerName: string;
  }>;
}

const RSS_SOURCES: Array<{
  url: string;
  sourceName: string;
  defaultCategory: NewsCategory;
}> = [
  { url: "https://feeds.bbci.co.uk/news/world/rss.xml", sourceName: "BBC World", defaultCategory: "World" },
  { url: "https://feeds.bbci.co.uk/news/technology/rss.xml", sourceName: "BBC Technology", defaultCategory: "Technology" },
  { url: "https://feeds.bbci.co.uk/news/business/rss.xml", sourceName: "BBC Business", defaultCategory: "Business" },
  { url: "https://feeds.bbci.co.uk/news/science_and_environment/rss.xml", sourceName: "BBC Science", defaultCategory: "Science" },
  { url: "https://feeds.bbci.co.uk/news/health/rss.xml", sourceName: "BBC Health", defaultCategory: "Health" },
  { url: "https://feeds.bbci.co.uk/news/education/rss.xml", sourceName: "BBC Education", defaultCategory: "Education" },
  { url: "https://feeds.bbci.co.uk/sport/rss.xml", sourceName: "BBC Sport", defaultCategory: "Sports" },
  { url: "https://feeds.bbci.co.uk/news/entertainment_and_arts/rss.xml", sourceName: "BBC Arts", defaultCategory: "Entertainment" },
  { url: "https://feeds.bbci.co.uk/news/politics/rss.xml", sourceName: "BBC Politics", defaultCategory: "Politics" },
  { url: "https://www.thehindu.com/news/national/feeder/default.rss", sourceName: "The Hindu", defaultCategory: "India" },
];

function stripHtml(raw: string): string {
  return raw
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

function makeSlug(text: string): string {
  return (
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 72) || "news-item"
  );
}

function makeId(url: string, title: string): string {
  return crypto.createHash("sha1").update(`${url}|${title}`).digest("hex").slice(0, 16);
}

export function classifyCategory(text: string, fallback: NewsCategory): NewsCategory {
  const lower = text.toLowerCase();
  if (/\b(india|delhi|mumbai|bengaluru|isro|rbi|lok sabha)\b/.test(lower)) return "India";
  if (/\b(ai|software|chip|cyber|tech|startup|apple|google|microsoft)\b/.test(lower)) return "Technology";
  if (/\b(market|economy|stock|gdp|bank|inflation|trade|business)\b/.test(lower)) return "Business";
  if (/\b(election|parliament|senate|minister|policy|diplomacy|government)\b/.test(lower)) return "Politics";
  if (/\b(cricket|football|tennis|olympic|match|tournament|fifa|ipl)\b/.test(lower)) return "Sports";
  if (/\b(nasa|space|quantum|climate|research|biology|physics|telescope)\b/.test(lower)) return "Science";
  if (/\b(film|cinema|music|festival|actor|oscar|theatre)\b/.test(lower)) return "Entertainment";
  if (/\b(university|school|exam|student|curriculum|scholarship)\b/.test(lower)) return "Education";
  if (/\b(health|vaccine|hospital|medical|nutrition|clinical|disease)\b/.test(lower)) return "Health";
  return NEWS_CATEGORIES.includes(fallback) ? fallback : "World";
}

function extractImageFromRssItem(item: Record<string, unknown>): string {
  const mediaThumb = item["media:thumbnail"] as { "@_url"?: string } | Array<{ "@_url"?: string }> | undefined;
  if (Array.isArray(mediaThumb) && mediaThumb[0]?.["@_url"]) return mediaThumb[0]["@_url"];
  if (mediaThumb && !Array.isArray(mediaThumb) && mediaThumb["@_url"]) return mediaThumb["@_url"];
  const mediaContent = item["media:content"] as { "@_url"?: string } | undefined;
  if (mediaContent?.["@_url"]) return mediaContent["@_url"];
  const enclosure = item.enclosure as { "@_url"?: string } | undefined;
  if (enclosure?.["@_url"]) return enclosure["@_url"];
  return "";
}

export class RssNewsProvider implements NewsProvider {
  name = "Permitted Public RSS Feeds";

  async fetchLatest(category?: NewsCategory) {
    const parser = new XMLParser({
      ignoreAttributes: false,
      attributeNamePrefix: "@_",
    });

    const selectedSources = category
      ? RSS_SOURCES.filter((s) => s.defaultCategory === category)
      : RSS_SOURCES.slice(0, 6);

    const settled = await Promise.allSettled(
      selectedSources.map(async (source) => {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 4500);
        try {
          const res = await fetch(source.url, {
            signal: controller.signal,
            headers: { "User-Agent": "OrbitlyEditorialReader/2.0" },
            next: { revalidate: 300 },
          });
          if (!res.ok) return [] as NormalizedNewsItem[];
          const xml = await res.text();
          const parsed = parser.parse(xml);
          const rawItems = parsed?.rss?.channel?.item;
          const list = Array.isArray(rawItems) ? rawItems : rawItems ? [rawItems] : [];

          return list.slice(0, 6).map((item: Record<string, unknown>, idx: number) => {
            const headline = stripHtml(String(item.title || "Untitled"));
            const desc = stripHtml(String(item.description || headline));
            const link = String(item.link || "https://www.bbc.com/news").trim();
            const pubDate = item.pubDate ? new Date(String(item.pubDate)) : new Date();
            const resolvedCategory = classifyCategory(
              `${headline} ${desc}`,
              source.defaultCategory
            );
            const summary = truncateWords(desc, 60);
            return {
              externalId: makeId(link, headline),
              slug: makeSlug(headline),
              headline,
              summary,
              keyPoints: summary
                .split(/[.?!]\s+/)
                .filter((s) => s.trim().length > 12)
                .slice(0, 3),
              category: resolvedCategory,
              sourceName: source.sourceName,
              sourceUrl: link,
              imageUrl: extractImageFromRssItem(item),
              publishedAt: Number.isNaN(pubDate.getTime())
                ? new Date().toISOString()
                : pubDate.toISOString(),
              isTrending: idx < 2,
              isBreaking: idx === 0,
              isDemoFallback: false,
            } satisfies NormalizedNewsItem;
          });
        } finally {
          clearTimeout(timer);
        }
      })
    );

    const items: NormalizedNewsItem[] = [];
    for (const r of settled) {
      if (r.status === "fulfilled") items.push(...r.value);
    }

    return {
      items,
      isLive: items.length > 0,
      providerName: this.name,
    };
  }
}

export class GNewsProvider implements NewsProvider {
  name = "GNews API";
  private apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  async fetchLatest(category?: NewsCategory) {
    const topicMap: Record<NewsCategory, string> = {
      India: "nation",
      World: "world",
      Technology: "technology",
      Business: "business",
      Politics: "nation",
      Sports: "sports",
      Science: "science",
      Entertainment: "entertainment",
      Education: "general",
      Health: "health",
    };
    const topic = category ? topicMap[category] : "general";
    const url = `https://gnews.io/api/v4/top-headlines?category=${topic}&lang=en&max=10&apikey=${encodeURIComponent(
      this.apiKey
    )}`;
    try {
      const res = await fetch(url, { next: { revalidate: 300 } });
      if (!res.ok) return { items: [], isLive: false, providerName: this.name };
      const data = await res.json();
      const articles = Array.isArray(data.articles) ? data.articles : [];
      const items: NormalizedNewsItem[] = articles.map(
        (a: Record<string, unknown>, idx: number) => {
          const headline = String(a.title || "Untitled");
          const desc = String(a.description || headline);
          const sourceObj = (a.source as { name?: string }) || {};
          const sourceUrl = String(a.url || "https://gnews.io");
          const summary = truncateWords(desc, 60);
          return {
            externalId: makeId(sourceUrl, headline),
            slug: makeSlug(headline),
            headline,
            summary,
            keyPoints: summary.split(/[.?!]\s+/).filter((s) => s.length > 10).slice(0, 3),
            category: category || classifyCategory(`${headline} ${desc}`, "World"),
            sourceName: sourceObj.name || "GNews Partner",
            sourceUrl,
            imageUrl: String(a.image || ""),
            publishedAt: String(a.publishedAt || new Date().toISOString()),
            isTrending: idx < 3,
            isBreaking: idx === 0,
            isDemoFallback: false,
          };
        }
      );
      return { items, isLive: items.length > 0, providerName: this.name };
    } catch {
      return { items: [], isLive: false, providerName: this.name };
    }
  }
}

// Clearly labeled archival/demo dataset used ONLY when external feeds are unreachable.
// Sources point to real institutional publications; marked isDemoFallback: true so UI discloses clearly.
export const DEMO_FALLBACK_ARTICLES: NormalizedNewsItem[] = [
  {
    externalId: "demo-india-isro-01",
    slug: "isro-expands-earth-observation-telemetry-network",
    headline: "Demo Archive: ISRO Expands Earth Observation Telemetry Network",
    headlineHi: "डेमो संग्रह: इसरो ने पृथ्वी अवलोकन टेलीमेट्री नेटवर्क का विस्तार किया",
    summary:
      "Demonstrating Orbitly's 60-word format using archival science coverage: India's space research agency outlines upgraded ground-station tracking for high-resolution agricultural, coastal, and meteorological satellites. The initiative improves monsoon forecasting accuracy and disaster-response lead times across South Asia while sharing calibrated climate datasets with university researchers.",
    summaryHi:
      "ऑर्बिटली के 60-शब्द प्रारूप का उदाहरण: भारत की अंतरिक्ष अनुसंधान एजेंसी ने कृषि, तटीय और मौसम उपग्रहों के लिए उन्नत ग्राउंड-स्टेशन ट्रैकिंग की रूपरेखा साझा की है, जिससे मानसून पूर्वानुमान और आपदा प्रबंधन की सटीकता में सुधार होता है।",
    keyPoints: [
      "Upgraded ground-station telemetry supports Earth observation missions.",
      "Improves monsoon and coastal weather forecasting models.",
      "Open climate datasets assist university researchers.",
    ],
    category: "India",
    sourceName: "ISRO Public Archive (Demo Mode)",
    sourceUrl: "https://www.isro.gov.in/",
    imageUrl: "",
    publishedAt: "2026-12-09T06:00:00.000Z",
    isTrending: true,
    isBreaking: true,
    isDemoFallback: true,
  },
  {
    externalId: "demo-tech-ai-02",
    slug: "open-standards-for-multilingual-ai-evaluation",
    headline: "Demo Archive: Open Benchmarks Focus on Indian Language AI Quality",
    headlineHi: "डेमो संग्रह: भारतीय भाषा AI गुणवत्ता के लिए खुले मानक",
    summary:
      "Demonstrating Orbitly's 60-word tech brief: Engineering teams increasingly evaluate language models on factual grounding, citation fidelity, and regional script accuracy in Hindi and English. Transparent benchmarks prioritize latency, hallucination reduction, and verifiable source attribution over raw parameter scale for consumer news and educational assistants.",
    summaryHi:
      "प्रौद्योगिकी संक्षेप उदाहरण: इंजीनियरिंग टीमें अब हिंदी और अंग्रेजी में तथ्यात्मक सटीकता, स्रोत उद्धरण और कम त्रुटियों के आधार पर AI मॉडल का मूल्यांकन कर रही हैं।",
    keyPoints: [
      "Benchmarks measure factual grounding and citation accuracy.",
      "Bilingual English-Hindi parity improves accessibility.",
      "Source attribution reduces unverified claims.",
    ],
    category: "Technology",
    sourceName: "Orbitly Demo Editorial Archive",
    sourceUrl: "https://www.w3.org/International/",
    imageUrl: "",
    publishedAt: "2026-12-09T05:30:00.000Z",
    isTrending: true,
    isBreaking: false,
    isDemoFallback: true,
  },
  {
    externalId: "demo-science-nasa-03",
    slug: "astronomical-ephemeris-precision-for-orbital-planning",
    headline: "Demo Archive: High-Precision Ephemeris Models Guide Deep-Space Tracking",
    headlineHi: "डेमो संग्रह: सटीक पंचांग और खगोलीय मॉडल अंतरिक्ष ट्रैकिंग में सहायक",
    summary:
      "Demonstrating Orbitly's science brief: Modern planetary ephemeris tables calculate solar, lunar, and planetary longitudes to sub-arcsecond precision across centuries. These open astronomical models power spacecraft navigation, eclipse timing, and sidereal reference frames while separating measurable celestial mechanics from cultural interpretations.",
    summaryHi:
      "विज्ञान संक्षेप उदाहरण: आधुनिक ग्रहीय पंचांग तालिकाएं सूर्य, चंद्रमा और ग्रहों की स्थिति की अत्यंत सटीक गणना करती हैं, जो अंतरिक्ष नेविगेशन और खगोलीय समय निर्धारण में उपयोगी हैं।",
    keyPoints: [
      "Ephemeris models track planetary coordinates to sub-arcsecond accuracy.",
      "Used in orbital mechanics and eclipse timing.",
      "Separates astronomical math from cultural astrology.",
    ],
    category: "Science",
    sourceName: "NASA JPL Horizons Archive (Demo Mode)",
    sourceUrl: "https://ssd.jpl.nasa.gov/horizons/",
    imageUrl: "",
    publishedAt: "2026-12-09T04:45:00.000Z",
    isTrending: true,
    isBreaking: false,
    isDemoFallback: true,
  },
  {
    externalId: "demo-business-04",
    slug: "digital-public-infrastructure-cross-border-payments",
    headline: "Demo Archive: Digital Public Infrastructure Accelerates Cross-Border Settlement",
    headlineHi: "डेमो संग्रह: डिजिटल पब्लिक इन्फ्रास्ट्रक्चर से सीमा-पार भुगतान तेज़",
    summary:
      "Demonstrating Orbitly's business brief: Interoperable instant-payment rails continue expanding bilateral corridors across Asia and the Middle East. Lower settlement fees and transparent exchange rates help small exporters and diaspora families transfer funds securely within seconds using mobile verification.",
    summaryHi:
      "व्यापार संक्षेप उदाहरण: त्वरित डिजिटल भुगतान प्रणालियों के विस्तार से छोटे निर्यातकों और परिवारों को कम शुल्क में सुरक्षित अंतरराष्ट्रीय लेन-देन की सुविधा मिल रही है।",
    keyPoints: [
      "Instant payment corridors lower cross-border transfer costs.",
      "Small exporters benefit from faster settlement.",
      "Mobile verification strengthens transaction security.",
    ],
    category: "Business",
    sourceName: "RBI / BIS Public Reports (Demo Mode)",
    sourceUrl: "https://www.bis.org/",
    imageUrl: "",
    publishedAt: "2026-12-09T04:00:00.000Z",
    isTrending: false,
    isBreaking: false,
    isDemoFallback: true,
  },
  {
    externalId: "demo-world-05",
    slug: "global-renewable-grid-storage-milestones",
    headline: "Demo Archive: Utility-Scale Grid Storage Expands Alongside Solar Capacity",
    headlineHi: "डेमो संग्रह: सौर ऊर्जा के साथ ग्रिड बैटरी भंडारण में वृद्धि",
    summary:
      "Demonstrating Orbitly's world brief: Energy regulators across Europe and Asia are pairing utility-scale solar farms with grid-forming battery installations to stabilize evening peak demand. Falling storage costs allow power operators to balance intermittent renewable generation without relying heavily on reserve fossil turbines.",
    summaryHi:
      "विश्व संक्षेप उदाहरण: यूरोप और एशिया में ऊर्जा नियामक शाम की मांग को संतुलित करने के लिए सौर संयंत्रों के साथ बड़े बैटरी भंडारण को जोड़ रहे हैं।",
    keyPoints: [
      "Grid-scale batteries stabilize evening electricity demand.",
      "Declining storage costs aid renewable integration.",
      "Reduces reliance on reserve fossil generation.",
    ],
    category: "World",
    sourceName: "IEA Public Briefs (Demo Mode)",
    sourceUrl: "https://www.iea.org/",
    imageUrl: "",
    publishedAt: "2026-12-09T03:20:00.000Z",
    isTrending: false,
    isBreaking: false,
    isDemoFallback: true,
  },
  {
    externalId: "demo-health-06",
    slug: "preventive-screening-telemedicine-rural-clinics",
    headline: "Demo Archive: Telemedicine Networks Expand Preventive Screening in Rural Clinics",
    headlineHi: "डेमो संग्रह: टेलीमेडिसिन नेटवर्क से ग्रामीण क्लीनिकों में जांच सुविधा बढ़ी",
    summary:
      "Demonstrating Orbitly's health brief: Public health partnerships are connecting primary clinics with specialist physicians through encrypted video triage and portable diagnostics. Early screening for hypertension, diabetes, and maternal nutrition reduces hospital travel burdens for rural households.",
    summaryHi:
      "स्वास्थ्य संक्षेप उदाहरण: टेलीमेडिसिन और पोर्टेबल जांच उपकरणों से ग्रामीण क्लीनिकों को विशेषज्ञ डॉक्टरों से जोड़ा जा रहा है।",
    keyPoints: [
      "Encrypted tele-consultations connect rural clinics to specialists.",
      "Focuses on early hypertension and diabetes screening.",
      "Cuts travel costs for patients in remote districts.",
    ],
    category: "Health",
    sourceName: "WHO Digital Health Archive (Demo Mode)",
    sourceUrl: "https://www.who.int/",
    imageUrl: "",
    publishedAt: "2026-12-09T02:30:00.000Z",
    isTrending: false,
    isBreaking: false,
    isDemoFallback: true,
  },
  {
    externalId: "demo-sports-07",
    slug: "sports-analytics-biomechanics-injury-prevention",
    headline: "Demo Archive: Biomechanics Telemetry Helps Athletes Lower Workload Injuries",
    headlineHi: "डेमो संग्रह: बायोमैकेनिक्स डेटा से खिलाड़ियों में चोट का जोखिम घटा",
    summary:
      "Demonstrating Orbitly's sports brief: National training academies increasingly pair wearable motion sensors with recovery science to monitor bowling, sprinting, and endurance workloads. Coaches use objective fatigue thresholds to schedule rest windows ahead of major multi-format tournaments.",
    summaryHi:
      "खेल संक्षेप उदाहरण: प्रशिक्षण अकादमियां खिलाड़ियों के कार्यभार और रिकवरी पर नज़र रखने के लिए मोशन सेंसर डेटा का उपयोग कर रही हैं।",
    keyPoints: [
      "Wearable telemetry tracks athlete workload and strain.",
      "Helps coaches schedule data-driven recovery windows.",
      "Lowers soft-tissue injury rates across seasons.",
    ],
    category: "Sports",
    sourceName: "Orbitly Sports Demo Archive",
    sourceUrl: "https://olympics.com/",
    imageUrl: "",
    publishedAt: "2026-12-09T01:45:00.000Z",
    isTrending: false,
    isBreaking: false,
    isDemoFallback: true,
  },
  {
    externalId: "demo-education-08",
    slug: "bilingual-stem-open-courseware-universities",
    headline: "Demo Archive: Universities Expand Bilingual STEM Open Courseware",
    headlineHi: "डेमो संग्रह: विश्वविद्यालयों ने द्विभाषी STEM ओपन कोर्सवेयर का विस्तार किया",
    summary:
      "Demonstrating Orbitly's education brief: Engineering and science faculties are publishing open-access lecture notes and interactive labs in both English and Hindi. Accessible terminology glossaries help first-generation college students bridge high-school transitions into computer science and data engineering.",
    summaryHi:
      "शिक्षा संक्षेप उदाहरण: विश्वविद्यालय अंग्रेजी और हिंदी दोनों में ओपन-एक्सेस STEM पाठ्यक्रम और शब्दावली उपलब्ध करा रहे हैं।",
    keyPoints: [
      "Open-access STEM lectures offered in English and Hindi.",
      "Terminology glossaries support first-generation learners.",
      "Interactive labs expand access beyond metro campuses.",
    ],
    category: "Education",
    sourceName: "UNESCO Open Education (Demo Mode)",
    sourceUrl: "https://www.unesco.org/",
    imageUrl: "",
    publishedAt: "2026-12-09T01:00:00.000Z",
    isTrending: false,
    isBreaking: false,
    isDemoFallback: true,
  },
  {
    externalId: "demo-politics-09",
    slug: "open-data-portals-municipal-transparency",
    headline: "Demo Archive: Municipal Open-Data Portals Track Civic Infrastructure Spending",
    headlineHi: "डेमो संग्रह: नगर निकायों के ओपन-डेटा पोर्टल से नागरिक खर्च की पारदर्शिता",
    summary:
      "Demonstrating Orbitly's politics brief: City administrations are publishing standardized open-budget dashboards showing ward-level road, water, and transit allocations. Civic researchers say machine-readable procurement filings improve public accountability and speed up citizen grievance audits.",
    summaryHi:
      "राजनीति संक्षेप उदाहरण: शहरी प्रशासन वार्ड-स्तरीय बुनियादी ढांचे और सार्वजनिक खरीद के आंकड़े ओपन-डेटा पोर्टल पर साझा कर रहे हैं।",
    keyPoints: [
      "Ward-level civic budgets published in open formats.",
      "Machine-readable procurement aids public audits.",
      "Strengthens local governance accountability.",
    ],
    category: "Politics",
    sourceName: "Open Government Partnership (Demo Mode)",
    sourceUrl: "https://www.opengovpartnership.org/",
    imageUrl: "",
    publishedAt: "2026-12-08T23:30:00.000Z",
    isTrending: false,
    isBreaking: false,
    isDemoFallback: true,
  },
  {
    externalId: "demo-entertainment-10",
    slug: "independent-cinema-restoration-digital-archives",
    headline: "Demo Archive: Film Archives Digitize Classic Regional Cinema in 4K",
    headlineHi: "डेमो संग्रह: फिल्म अभिलेखागार ने क्लासिक क्षेत्रीय सिनेमा का 4K संरक्षण शुरू किया",
    summary:
      "Demonstrating Orbitly's culture brief: Heritage preservation studios are restoring nitrate and celluloid reels from regional film movements into 4K archival masters. Subtitled retrospectives allow younger audiences worldwide to discover mid-century storytelling and acoustic film scores.",
    summaryHi:
      "मनोरंजन संक्षेप उदाहरण: विरासत संरक्षण स्टूडियो क्षेत्रीय सिनेमा की पुरानी रीलों को 4K डिजिटल प्रारूप में सुरक्षित कर रहे हैं।",
    keyPoints: [
      "Celluloid regional films restored to 4K archival masters.",
      "Multilingual subtitles broaden global festival access.",
      "Preserves historic soundtracks and cinematography.",
    ],
    category: "Entertainment",
    sourceName: "FIAF Film Archive Briefs (Demo Mode)",
    sourceUrl: "https://www.fiafnet.org/",
    imageUrl: "",
    publishedAt: "2026-12-08T22:00:00.000Z",
    isTrending: false,
    isBreaking: false,
    isDemoFallback: true,
  },
];

export function getActiveNewsProvider(): NewsProvider {
  if (process.env.NEWS_PROVIDER === "gnews" && process.env.GNEWS_API_KEY) {
    return new GNewsProvider(process.env.GNEWS_API_KEY);
  }
  return new RssNewsProvider();
}

export async function syncAndFetchNews(options?: {
  category?: NewsCategory;
  forceSync?: boolean;
}): Promise<{
  items: NormalizedNewsItem[];
  isLive: boolean;
  providerName: string;
}> {
  const db = await connectDB();
  const provider = getActiveNewsProvider();

  let liveItems: NormalizedNewsItem[] = [];
  let isLive = false;

  // Check if DB already has recent live articles within the last 10 minutes
  if (db && !options?.forceSync) {
    const tenMinsAgo = new Date(Date.now() - 10 * 60 * 1000);
    const recentCount = await NewsArticle.countDocuments({
      moderationStatus: "approved",
      updatedAt: { $gte: tenMinsAgo },
      ...(options?.category ? { category: options.category } : {}),
    });
    if (recentCount >= 4) {
      const cachedDocs = await NewsArticle.find({
        moderationStatus: "approved",
        ...(options?.category ? { category: options.category } : {}),
      })
        .sort({ publishedAt: -1 })
        .limit(40)
        .lean();

      const mapped = cachedDocs.map((d) => ({
        externalId: d.externalId,
        slug: d.slug,
        headline: d.headline,
        headlineHi: d.headlineHi,
        summary: d.summary,
        summaryHi: d.summaryHi,
        keyPoints: d.keyPoints,
        category: d.category as NewsCategory,
        sourceName: d.sourceName,
        sourceUrl: d.sourceUrl,
        imageUrl: d.imageUrl,
        publishedAt: new Date(d.publishedAt).toISOString(),
        isTrending: d.isTrending,
        isBreaking: d.isBreaking,
        isDemoFallback: d.isDemoFallback,
      }));
      return {
        items: mapped,
        isLive: mapped.some((m) => !m.isDemoFallback),
        providerName: mapped.some((m) => !m.isDemoFallback)
          ? provider.name
          : "Orbitly Editorial Demo Archive",
      };
    }
  }

  try {
    const fetched = await provider.fetchLatest(options?.category);
    liveItems = fetched.items;
    isLive = fetched.isLive;
  } catch {
    isLive = false;
  }

  const finalItems =
    liveItems.length > 0
      ? liveItems
      : options?.category
      ? DEMO_FALLBACK_ARTICLES.filter((a) => a.category === options.category)
      : DEMO_FALLBACK_ARTICLES;

  if (db && finalItems.length > 0) {
    await Promise.all(
      finalItems.map((item) =>
        NewsArticle.findOneAndUpdate(
          { externalId: item.externalId },
          {
            $setOnInsert: {
              externalId: item.externalId,
              slug: item.slug,
              headline: item.headline,
              headlineHi: item.headlineHi || "",
              summary: item.summary,
              summaryHi: item.summaryHi || "",
              keyPoints: item.keyPoints,
              category: item.category,
              sourceName: item.sourceName,
              sourceUrl: item.sourceUrl,
              imageUrl: item.imageUrl || "",
              publishedAt: new Date(item.publishedAt),
              isTrending: item.isTrending,
              isBreaking: item.isBreaking,
              isDemoFallback: item.isDemoFallback,
              moderationStatus: "approved",
            },
          },
          { upsert: true }
        )
      )
    );

    const dbDocs = await NewsArticle.find({
      moderationStatus: "approved",
      ...(options?.category ? { category: options.category } : {}),
    })
      .sort({ isDemoFallback: 1, publishedAt: -1 })
      .limit(50)
      .lean();

    if (dbDocs.length > 0) {
      return {
        items: dbDocs.map((d) => ({
          externalId: d.externalId,
          slug: d.slug,
          headline: d.headline,
          headlineHi: d.headlineHi,
          summary: d.summary,
          summaryHi: d.summaryHi,
          keyPoints: d.keyPoints,
          category: d.category as NewsCategory,
          sourceName: d.sourceName,
          sourceUrl: d.sourceUrl,
          imageUrl: d.imageUrl,
          publishedAt: new Date(d.publishedAt).toISOString(),
          isTrending: d.isTrending,
          isBreaking: d.isBreaking,
          isDemoFallback: d.isDemoFallback,
        })),
        isLive: dbDocs.some((d) => !d.isDemoFallback),
        providerName: dbDocs.some((d) => !d.isDemoFallback)
          ? provider.name
          : "Orbitly Editorial Demo Archive",
      };
    }
  }

  return {
    items: finalItems,
    isLive,
    providerName: isLive ? provider.name : "Orbitly Editorial Demo Archive",
  };
}
