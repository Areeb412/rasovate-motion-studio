import { describe, expect, it } from "vitest";
import {
  ANIMATED_OFFER_TYPES,
  AnimatedOfferSpec,
  buildTopicStillSpecs,
  CAROUSEL_GRAMMARS,
  CarouselSpec,
  SinglePostSpec,
  STATIC_POST_TYPES,
} from "../../src/stills/schema";
import { analyzeStillProbe } from "../../src/stills/render";

describe("B6 Still Mode schemas & grammar enforcement", () => {
  it("supports all 9 carousel grammars and enforces hook <= 8 words, proof, CTA, and zero placeholders", () => {
    expect(CAROUSEL_GRAMMARS).toHaveLength(9);
    for (const grammar of CAROUSEL_GRAMMARS) {
      const parsed = CarouselSpec.parse({
        id: `test_${grammar.replace(/-/g, "_")}`,
        style_pack: "editorial-swiss",
        grammar,
        aspect: "4:5",
        slides: [
          { role: "hook", headline: "Five systems beat daily guesswork" },
          grammar === "quiz"
            ? { role: "quiz", headline: "Which format drives saves?", options: ["Carousel", "Raw text"], answerIndex: 0 }
            : { role: "proof", headline: "Consistent teams publish 5x faster", metric: "5x", metricLabel: "Output velocity" },
          { role: "cta", headline: "Save this checklist for Monday", ctaLabel: "FOLLOW NOW" },
        ],
      });
      expect(parsed.grammar).toBe(grammar);
    }

    // Hook > 8 words rejected
    expect(() =>
      CarouselSpec.parse({
        id: "bad_hook",
        grammar: "list",
        slides: [
          { role: "hook", headline: "One two three four five six seven eight nine ten words" },
          { role: "proof", headline: "Real metric", metric: "3x" },
          { role: "cta", headline: "Try it today", ctaLabel: "START" },
        ],
      }),
    ).toThrow(/<= 8 words/);

    // Placeholder text rejected
    expect(() =>
      CarouselSpec.parse({
        id: "bad_placeholder",
        grammar: "list",
        slides: [
          { role: "hook", headline: "TBD headline here" },
          { role: "proof", headline: "Real proof", metric: "2x" },
          { role: "cta", headline: "Follow us", ctaLabel: "GO" },
        ],
      }),
    ).toThrow(/placeholder/);

    // Missing proof/quiz slide rejected
    expect(() =>
      CarouselSpec.parse({
        id: "no_proof",
        grammar: "list",
        slides: [
          { role: "hook", headline: "Short punchy hook" },
          { role: "point", headline: "Just a point" },
          { role: "cta", headline: "Follow us", ctaLabel: "GO" },
        ],
      }),
    ).toThrow(/proof/);
  });

  it("validates all 8 static post types and all 7 animated offer / Black Friday types", () => {
    expect(STATIC_POST_TYPES).toHaveLength(8);
    for (const type of STATIC_POST_TYPES) {
      const p = SinglePostSpec.parse({
        id: `post_${type.replace(/-/g, "_")}`,
        type,
        aspect: "1:1",
        headline: "One repeatable pipeline beats random effort",
      });
      expect(p.type).toBe(type);
    }

    expect(ANIMATED_OFFER_TYPES).toHaveLength(7);
    for (const type of ANIMATED_OFFER_TYPES) {
      const o = AnimatedOfferSpec.parse({
        id: `offer_${type.replace(/-/g, "_")}`,
        type,
        aspect: "4:5",
        headline: "BLACK FRIDAY STUDIO PASS",
        offerBadge: "40% OFF",
      });
      expect(o.type).toBe(type);
    }
  });

  it("builds a complete 8-slide carousel + single post from one grounded topic brief", () => {
    const { carousel, post } = buildTopicStillSpecs({
      id: "topic_content_engine",
      style_pack: "editorial-swiss",
      grammar: "how-to",
      aspect: "4:5",
      brand_handle: "@rasovate",
      hook: "Turn 1 script into 5 posts",
      points: [
        { title: "Capture one real customer question", body: "Start with a question your buyers already ask every week." },
        { title: "Write one tight 30-second script", body: "Keep one clear claim, one proof point, and one next step." },
        { title: "Lock your brand tokens once", body: "Fonts, palette, and safe zones carry across every format." },
        { title: "Generate reel, carousel, and post", body: "Render video, LinkedIn PDF slides, and square still together." },
        { title: "Approve in chat and schedule", body: "Review contact sheets in seconds and publish automatically." },
      ],
      proof: { metric: "5x", metricLabel: "Posts from 1 script", headline: "Zero extra editing hours", body: "One approved script produces a reel, an 8-slide carousel, and a single post." },
      cta: { headline: "Ready to run your studio daily?", ctaLabel: "START YOUR PACK", body: "Reply PACK to get the full template." },
    });
    expect(carousel.slides).toHaveLength(8);
    expect(carousel.slides[0].role).toBe("hook");
    expect(carousel.slides[6].role).toBe("proof");
    expect(carousel.slides[7].role).toBe("cta");
    expect(post.type).toBe("stat");
    expect(post.metric).toBe("5x");
  });

  it("catches contrast, overlap, out-of-frame, and min-size defects in still DOM QA", () => {
    const clean = analyzeStillProbe(
      {
        beat: 1,
        f: 0,
        texts: [
          { slot: "slide-headline", text: "Hello World", x: 72, y: 200, w: 600, h: 90, fontPx: 64, color: "rgb(15, 23, 42)", bg: "rgb(255, 255, 255)", opacity: 1 },
          { slot: "slide-body", text: "Clean supporting copy", x: 72, y: 340, w: 700, h: 60, fontPx: 34, color: "rgb(15, 23, 42)", bg: "rgb(255, 255, 255)", opacity: 1 },
        ],
      },
      1,
      1080,
      1350,
    );
    expect(clean.every((c) => c.pass)).toBe(true);

    const broken = analyzeStillProbe(
      {
        beat: 1,
        f: 0,
        texts: [
          { slot: "a", text: "Low contrast tiny", x: -20, y: 100, w: 400, h: 40, fontPx: 18, color: "rgb(200, 200, 200)", bg: "rgb(255, 255, 255)", opacity: 1 },
          { slot: "b", text: "Overlapping text", x: 10, y: 110, w: 400, h: 40, fontPx: 32, color: "rgb(15, 23, 42)", bg: "rgb(255, 255, 255)", opacity: 1 },
        ],
      },
      1,
      1080,
      1350,
    );
    expect(broken.find((c) => c.name === "text-inside-frame")?.pass).toBe(false);
    expect(broken.find((c) => c.name === "min-text-size")?.pass).toBe(false);
    expect(broken.find((c) => c.name === "text-overlap")?.pass).toBe(false);
    expect(broken.find((c) => c.name === "contrast")?.pass).toBe(false);
  });
});
