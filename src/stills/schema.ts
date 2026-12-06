// B6 (S9) Still Mode: strict Zod schemas & validators for 9 Carousel Format Grammars, 8 Static Single-Post Types,
// and 7 Animated Offer / Black Friday Post Types (including zero-placeholder & hook <= 8 words rules).
import { z } from "zod";
import { BrandKit } from "../../contracts/engine_v1/schema";

const PLACEHOLDER_RE = /\b(tbd|todo|placeholder|lorem|ipsum|n\/a|xxx)\b|\?\?\?/i;
const cleanText = (min = 1, max = 220) =>
  z
    .string()
    .trim()
    .min(min)
    .max(max)
    .refine((s) => !PLACEHOLDER_RE.test(s), "placeholder text refused (use real grounded copy)");

export const StillAspect = z.enum(["4:5", "1:1", "9:16"]).default("4:5");
export type StillAspect = z.infer<typeof StillAspect>;

export const STILL_SIZES: Record<StillAspect, { w: number; h: number }> = {
  "4:5": { w: 1080, h: 1350 },
  "1:1": { w: 1080, h: 1080 },
  "9:16": { w: 1080, h: 1920 },
};

export const CAROUSEL_GRAMMARS = [
  "list",
  "how-to",
  "case-study",
  "story",
  "opinion",
  "reference",
  "news",
  "showcase",
  "quiz",
] as const;
export type CarouselGrammar = (typeof CAROUSEL_GRAMMARS)[number];

export const SlideRole = z.enum(["hook", "point", "step", "proof", "quiz", "cta"]);
export type SlideRole = z.infer<typeof SlideRole>;

export const CarouselSlide = z.object({
  role: SlideRole,
  eyebrow: cleanText(1, 48).optional(),
  headline: cleanText(2, 110),
  body: cleanText(2, 220).optional(),
  bullets: z.array(cleanText(2, 90)).max(4).optional(),
  metric: cleanText(1, 32).optional(),
  metricLabel: cleanText(1, 64).optional(),
  options: z.array(cleanText(1, 60)).min(2).max(4).optional(),
  answerIndex: z.number().int().min(0).max(3).optional(),
  ctaLabel: cleanText(2, 48).optional(),
  handle: cleanText(2, 48).optional(),
  icon: z.string().min(1).max(32).optional(),
});
export type CarouselSlide = z.infer<typeof CarouselSlide>;

export const CarouselSpec = z
  .object({
    id: z.string().regex(/^[a-zA-Z0-9_-]{2,64}$/),
    client_id: z.string().min(1).max(64).default("default"),
    style_pack: z.string().min(1).default("editorial-swiss"),
    grammar: z.enum(CAROUSEL_GRAMMARS),
    aspect: StillAspect,
    brand_kit: BrandKit.optional(),
    brand_handle: cleanText(2, 48).optional(),
    animated: z.boolean().default(false),
    slides: z.array(CarouselSlide).min(3).max(12),
  })
  .superRefine((spec, ctx) => {
    const first = spec.slides[0];
    if (first.role !== "hook") {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["slides", 0, "role"], message: "slide 1 must have role 'hook'" });
    }
    const hookWords = first.headline.trim().split(/\s+/).filter(Boolean).length;
    if (hookWords > 8) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["slides", 0, "headline"], message: `hook slide must be <= 8 words (got ${hookWords})` });
    }
    const last = spec.slides[spec.slides.length - 1];
    if (last.role !== "cta") {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["slides", spec.slides.length - 1, "role"], message: "final slide must have role 'cta'" });
    }
    if (!spec.slides.some((s) => s.role === "proof" || s.role === "quiz")) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["slides"], message: "carousel must include at least one 'proof' (or 'quiz') slide" });
    }
    spec.slides.forEach((s, idx) => {
      if (s.body && s.body.trim().split(/\s+/).length > 34) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["slides", idx, "body"], message: "keep one idea per slide (body <= 34 words)" });
      }
      if (s.role === "quiz" && (!s.options || s.options.length < 2)) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["slides", idx, "options"], message: "quiz slide requires 2-4 options" });
      }
    });
  });
export type CarouselSpec = z.infer<typeof CarouselSpec>;
export type CarouselSpecInput = z.input<typeof CarouselSpec>;

// 8 Static Single-Post Types
export const STATIC_POST_TYPES = [
  "quote",
  "stat",
  "tip",
  "announcement",
  "testimonial",
  "before-after",
  "event",
  "offer",
] as const;
export type StaticPostType = (typeof STATIC_POST_TYPES)[number];

export const SinglePostSpec = z.object({
  id: z.string().regex(/^[a-zA-Z0-9_-]{2,64}$/),
  client_id: z.string().min(1).max(64).default("default"),
  style_pack: z.string().min(1).default("editorial-swiss"),
  type: z.enum(STATIC_POST_TYPES),
  aspect: StillAspect,
  brand_kit: BrandKit.optional(),
  brand_handle: cleanText(2, 48).optional(),
  eyebrow: cleanText(1, 48).optional(),
  headline: cleanText(2, 120),
  body: cleanText(2, 220).optional(),
  metric: cleanText(1, 32).optional(),
  metricLabel: cleanText(1, 64).optional(),
  author: cleanText(2, 64).optional(),
  authorRole: cleanText(2, 64).optional(),
  rating: z.number().int().min(1).max(5).optional(),
  beforeLabel: cleanText(1, 40).optional(),
  beforeText: cleanText(2, 110).optional(),
  afterLabel: cleanText(1, 40).optional(),
  afterText: cleanText(2, 110).optional(),
  bullets: z.array(cleanText(2, 90)).max(4).optional(),
  eventDate: cleanText(2, 40).optional(),
  eventTime: cleanText(2, 40).optional(),
  eventVenue: cleanText(2, 64).optional(),
  promoCode: cleanText(2, 32).optional(),
  discountBadge: cleanText(2, 32).optional(),
  ctaLabel: cleanText(2, 48).optional(),
});
export type SinglePostSpec = z.infer<typeof SinglePostSpec>;
export type SinglePostSpecInput = z.input<typeof SinglePostSpec>;

// 7 Animated Offer & Notion Part 6 Black Friday Post Types
export const ANIMATED_OFFER_TYPES = [
  "countdown",
  "low-battery",
  "spin-to-win",
  "billboard",
  "branded-bag",
  "photo-pile",
  "basket-fill",
] as const;
export type AnimatedOfferType = (typeof ANIMATED_OFFER_TYPES)[number];

export const AnimatedOfferSpec = z.object({
  id: z.string().regex(/^[a-zA-Z0-9_-]{2,64}$/),
  client_id: z.string().min(1).max(64).default("default"),
  style_pack: z.string().min(1).default("bold-kinetic"),
  type: z.enum(ANIMATED_OFFER_TYPES),
  aspect: StillAspect,
  duration_s: z.number().min(3).max(8).default(5),
  brand_kit: BrandKit.optional(),
  brand_name: cleanText(1, 36).default("RASOVATE"),
  eyebrow: cleanText(1, 48).optional(),
  headline: cleanText(2, 90),
  offerBadge: cleanText(2, 32),
  promoCode: cleanText(2, 32).optional(),
  ctaLabel: cleanText(2, 48).default("SHOP NOW"),
  countdown: z.object({ days: z.number().int().min(0).max(99), hours: z.number().int().min(0).max(23), mins: z.number().int().min(0).max(59), secs: z.number().int().min(0).max(59) }).optional(),
  batteryStartPct: z.number().int().min(5).max(35).default(18),
  wheelPrizes: z.array(cleanText(1, 20)).min(4).max(8).optional(),
  winIndex: z.number().int().min(0).max(7).default(0),
  items: z.array(cleanText(2, 40)).min(2).max(5).optional(),
});
export type AnimatedOfferSpec = z.infer<typeof AnimatedOfferSpec>;
export type AnimatedOfferSpecInput = z.input<typeof AnimatedOfferSpec>;

/** Deterministic 8-slide carousel + single-post builder from a grounded topic brief (zero invented facts). */
export type TopicBrief = {
  id: string;
  client_id?: string;
  style_pack?: string;
  grammar?: CarouselGrammar;
  aspect?: StillAspect;
  brand_handle?: string;
  hook: string;
  points: { title: string; body: string }[];
  proof: { metric: string; metricLabel: string; headline: string; body: string };
  cta: { headline: string; ctaLabel: string; body?: string };
  postType?: StaticPostType;
};

export function buildTopicStillSpecs(brief: TopicBrief): { carousel: CarouselSpec; post: SinglePostSpec } {
  const pack = brief.style_pack ?? "editorial-swiss";
  const aspect = brief.aspect ?? "4:5";
  const grammar = brief.grammar ?? "how-to";
  const middle = brief.points.slice(0, 5);
  const slides: CarouselSlide[] = [
    { role: "hook", eyebrow: grammar.toUpperCase(), headline: brief.hook, body: `${middle.length} practical moves you can ship today.`, icon: "Sparkles" },
    ...middle.map((pt, i) => ({
      role: (grammar === "how-to" ? "step" : "point") as SlideRole,
      eyebrow: grammar === "how-to" ? `STEP 0${i + 1}` : `0${i + 1}`,
      headline: pt.title,
      body: pt.body,
      icon: ["Layers", "Zap", "Target", "CheckCircle2", "TrendingUp"][i % 5],
    })),
    {
      role: "proof",
      eyebrow: "PROVEN RESULT",
      headline: brief.proof.headline,
      body: brief.proof.body,
      metric: brief.proof.metric,
      metricLabel: brief.proof.metricLabel,
      icon: "Award",
    },
    {
      role: "cta",
      eyebrow: "NEXT STEP",
      headline: brief.cta.headline,
      body: brief.cta.body,
      ctaLabel: brief.cta.ctaLabel,
      handle: brief.brand_handle,
    },
  ];
  const carousel = CarouselSpec.parse({
    id: `${brief.id}_carousel`,
    client_id: brief.client_id ?? "default",
    style_pack: pack,
    grammar,
    aspect,
    brand_handle: brief.brand_handle,
    slides,
  });
  const post = SinglePostSpec.parse({
    id: `${brief.id}_post`,
    client_id: brief.client_id ?? "default",
    style_pack: pack,
    type: brief.postType ?? "stat",
    aspect: "1:1",
    brand_handle: brief.brand_handle,
    eyebrow: "KEY TAKEAWAY",
    headline: brief.proof.headline,
    body: brief.proof.body,
    metric: brief.proof.metric,
    metricLabel: brief.proof.metricLabel,
    ctaLabel: brief.cta.ctaLabel,
  });
  return { carousel, post };
}
