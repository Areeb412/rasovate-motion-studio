// B6 (S9) Acceptance & Evidence Runner:
// 1) 1 topic -> 8-slide carousel (1080x1350 PNGs + LinkedIn PDF + contact sheet + animated slide MP4) + single post (1080x1080 PNG)
// 2) Renders representative samples across all 9 carousel grammars, all 8 static post types, and all 7 animated offer/Black Friday types
//    (including real MP4 for countdown), running real Chromium DOM text QA on EVERY single slide/post.
// 3) Writes evidence contact sheets into evidence_2026-12-06/ for independent visual review.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { RemotionRenderer } from "../src/render/remotion";
import { buildTopicStillSpecs, CAROUSEL_GRAMMARS, STATIC_POST_TYPES, ANIMATED_OFFER_TYPES, type StaticPostType, type AnimatedOfferType } from "../src/stills/schema";
import { renderAnimatedOffer, renderCarousel, renderSinglePost } from "../src/stills/render";
import { writeJson } from "../src/jobs/util";

const ROOT = process.cwd();
const OUT = path.resolve("out/b6_stills");
const EV = "/mnt/d/Rasovate Setup/AI-Content-System/Research_Architecture_2026-11-28/evidence_2026-12-06";
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(EV, { recursive: true });

function runTools(args: string[]) {
  const py = path.join(ROOT, ".venv-cutout/bin/python");
  execFileSync(fs.existsSync(py) ? py : "python3", [path.join(ROOT, "scripts/dev/still_pack_tools.py"), ...args], { stdio: "inherit" });
}

async function main() {
  const r = new RemotionRenderer();
  let failures = 0;
  const summary: Record<string, unknown> = {};

  try {
    // 1. Flagship 1-topic 8-slide Carousel + Single Post (same topic & pack 'editorial-swiss' as the reel!)
    const { carousel, post } = buildTopicStillSpecs({
      id: "topic_five_posts",
      client_id: "b6_demo",
      style_pack: "editorial-swiss",
      grammar: "how-to",
      aspect: "4:5",
      brand_handle: "@rasovate",
      hook: "One script becomes five posts",
      points: [
        { title: "Start with 3 proven ideas", body: "Research pulls topics your buyers already save and share every week." },
        { title: "Write once in your voice", body: "Draft a tight 30-second script with one claim and one proof point." },
        { title: "Build scenes in your brand pack", body: "Your colors, fonts, and safe zones apply automatically to every frame." },
        { title: "Spin off slides and stills", body: "Turn the exact same script into an 8-slide LinkedIn PDF and square post." },
        { title: "Approve once in chat", body: "Review contact sheets in seconds and publish across every channel." },
      ],
      proof: {
        metric: "5x",
        metricLabel: "Posts from 1 approved script",
        headline: "Five posts a day, without a team",
        body: "One brand system produces your reel, 8-slide carousel, and single post together.",
      },
      cta: {
        headline: "Ready to ship five posts from one script?",
        ctaLabel: "GET THE STUDIO PACK",
        body: "Save this guide and share it with your marketing lead.",
      },
      postType: "stat",
    });

    const carRes = await renderCarousel(carousel, { root: ROOT, outRoot: OUT, renderer: r });
    console.log(`8-slide carousel QA: ${carRes.qa.pass ? "PASS" : "FAIL"} (${carRes.slides.length} PNGs + PDF + contact sheet)`);
    if (!carRes.qa.pass) {
      failures++;
      console.error("carousel QA fail:", carRes.qa.checks.filter((c) => !c.pass));
    }

    // Prove animated carousel MP4 export on slide 1 (3s @ 30fps)
    const animSlideMp4 = path.join(carRes.dir, "slide_01_animated.mp4");
    await r.renderVideo({
      compositionId: "StillSlide",
      inputProps: {
        kind: "carousel",
        pack: (await import("../src/packs/load")).loadPack(carousel.style_pack, ROOT),
        slide: carousel.slides[0],
        slideIndex: 0,
        slideTotal: carousel.slides.length,
        grammar: carousel.grammar,
        brandHandle: carousel.brand_handle,
        animated: true,
        qa: false,
        width: 1080,
        height: 1350,
        seconds: 3,
      },
      outFile: animSlideMp4,
      profile: "final",
    });
    console.log(`animated carousel slide MP4: ${Math.round(fs.statSync(animSlideMp4).size / 1024)} KB`);

    const postRes = await renderSinglePost(post, { root: ROOT, outRoot: OUT, renderer: r });
    console.log(`topic single post (1:1) QA: ${postRes.qa.pass ? "PASS" : "FAIL"}`);
    if (!postRes.qa.pass) {
      failures++;
      console.error("post QA fail:", postRes.qa.checks.filter((c) => !c.pass));
    }

    // Also prove 9:16 story still size
    const storyRes = await renderSinglePost({ ...post, id: "topic_five_posts_story", aspect: "9:16", type: "tip", bullets: ["Write one tight 30s script", "Reuse brand tokens everywhere", "Approve contact sheets in chat"] }, { root: ROOT, outRoot: OUT, renderer: r });
    console.log(`story still (9:16) QA: ${storyRes.qa.pass ? "PASS" : "FAIL"}`);
    if (!storyRes.qa.pass) failures++;

    // Copy flagship 8-slide contact sheet + PDF to evidence folder
    fs.copyFileSync(carRes.contact_sheet, path.join(EV, "ms_b6_carousel_8slide_contact_sheet.png"));
    fs.copyFileSync(carRes.pdf, path.join(EV, "ms_b6_carousel_8slide_linkedin.pdf"));

    // 2. Render 1 DISTINCTIVE signature interior slide for each of the 9 Carousel Grammars across 9 distinct packs!
    const grammarPngs: string[] = [];
    const grammarConfigs: Array<{
      grammar: (typeof CAROUSEL_GRAMMARS)[number];
      pack: string;
      hook: string;
      signatureSlide: Record<string, unknown>;
    }> = [
      {
        grammar: "list",
        pack: "editorial-swiss",
        hook: "Five habits of consistent brands",
        signatureSlide: { role: "point", eyebrow: "LIST · TOP 3", headline: "Three checks before you hit publish", bullets: ["1. Hook fits in 8 words or fewer", "2. One concrete metric on slide 7", "3. Clear swipe and save prompt"], icon: "ListChecks" },
      },
      {
        grammar: "how-to",
        pack: "bouncy",
        hook: "How to ship daily in 20 minutes",
        signatureSlide: { role: "step", eyebrow: "HOW-TO · STEP 02", headline: "Lock your brand tokens once", body: "Set your fonts, palette, and safe areas in one style card so every slide matches your reels automatically.", icon: "Wand2" },
      },
      {
        grammar: "case-study",
        pack: "blueprint",
        hook: "How one team tripled saves",
        signatureSlide: { role: "proof", eyebrow: "CASE STUDY · RESULT", headline: "Zero extra editing headcount", body: "Switching from manual decks to template packs tripled weekly LinkedIn carousel saves in 30 days.", metric: "+310%", metricLabel: "Carousel saves in 30 days", icon: "TrendingUp" },
      },
      {
        grammar: "story",
        pack: "paper-collage",
        hook: "Why we rebuilt our content loop",
        signatureSlide: { role: "point", eyebrow: "STORY · TURNING POINT", headline: "We spent six hours on one deck", body: "Every Monday vanished into resizing slides by hand—until we tied reels, carousels, and posts to one script.", icon: "BookOpen" },
      },
      {
        grammar: "opinion",
        pack: "bold-kinetic",
        hook: "Stop editing every post from scratch",
        signatureSlide: { role: "point", eyebrow: "HOT TAKE · OPINION", headline: "CONSISTENCY BEATS VIRAL LUCK", body: "Audiences trust the brand that shows up five times a week with sharp, recognizable visuals.", icon: "Flame" },
      },
      {
        grammar: "reference",
        pack: "tech",
        hook: "Your 2026 short-form size guide",
        signatureSlide: { role: "point", eyebrow: "REFERENCE · CHEAT SHEET", headline: "Native export specs to bookmark", bullets: ["9:16 Reels · 1080 × 1920 px", "4:5 Carousel · 1080 × 1350 px", "1:1 Feed Post · 1080 × 1080 px"], icon: "Terminal" },
      },
      {
        grammar: "news",
        pack: "minimalistic",
        hook: "Still Mode ships in Motion Studio",
        signatureSlide: { role: "point", eyebrow: "NEWS · DEC 2026", headline: "LinkedIn PDFs now export natively", body: "One command turns any approved reel script into 4:5 PNGs, a multi-page PDF, and a chat contact sheet.", icon: "Newspaper" },
      },
      {
        grammar: "showcase",
        pack: "glossy-3d-ui",
        hook: "Inside the Motion Studio suite",
        signatureSlide: { role: "proof", eyebrow: "SHOWCASE · FEATURE", headline: "27 compiled packs ready out of the box", body: "Every pack shares WCAG contrast checks, safe zones, and deterministic Chromium rendering.", metric: "27", metricLabel: "Compiled style packs", icon: "Sparkles" },
      },
      {
        grammar: "quiz",
        pack: "neon-glow",
        hook: "Test your short-form playbook",
        signatureSlide: { role: "quiz", eyebrow: "QUICK QUIZ", headline: "Which format gets saved most on LinkedIn?", options: ["8-slide PDF Carousel", "Plain text update", "External link"], answerIndex: 0 },
      },
    ];
    for (const cfg of grammarConfigs) {
      const g = cfg.grammar;
      const gRes = await renderCarousel(
        {
          id: `grammar_${g.replace(/-/g, "_")}`,
          client_id: "b6_grammars",
          style_pack: cfg.pack,
          grammar: g,
          aspect: "4:5",
          brand_handle: "@rasovate",
          slides: [
            { role: "hook", eyebrow: g.toUpperCase(), headline: cfg.hook, body: "Swipe through the full breakdown." },
            cfg.signatureSlide as never,
            ...(cfg.signatureSlide.role !== "proof" && cfg.signatureSlide.role !== "quiz"
              ? [{ role: "proof" as const, eyebrow: "PROOF", headline: "Teams save 4 hours every week", metric: "4h", metricLabel: "Saved per campaign" }]
              : []),
            { role: "cta", eyebrow: "TRY IT", headline: "Build your next pack in minutes", ctaLabel: "START NOW" },
          ],
        },
        { root: ROOT, outRoot: OUT, renderer: r },
      );
      if (!gRes.qa.pass) {
        failures++;
        console.error(`grammar ${g} QA fail:`, gRes.qa.checks.filter((c) => !c.pass));
      }
      // Show each grammar's distinctive interior signature slide (#02) on the 9-grammar proof sheet!
      grammarPngs.push(gRes.slides[1]);
    }
    runTools(["--contact", path.join(EV, "ms_b6_carousel_9grammars.png"), "--cols", "3", "--thumb-w", "360", ...grammarPngs]);

    // 3. Render ALL 8 Static Single-Post Types (1080x1080) + contact sheet
    const postFixtures: Record<StaticPostType, Record<string, unknown>> = {
      quote: { style_pack: "editorial-swiss", headline: "Systems beat daily willpower when you publish five times a week.", author: "Areeb Khan", authorRole: "Founder, Rasovate" },
      stat: { style_pack: "glossy-3d-ui", headline: "More output from one approved script", metric: "5x", metricLabel: "Reel + Carousel + Post", body: "Zero extra editing passes required." },
      tip: { style_pack: "flat-illustrated", headline: "Three rules for swipe-worthy carousels", bullets: ["Keep slide 1 under 8 words", "Put exactly one idea per slide", "End with a concrete proof and CTA"] },
      announcement: { style_pack: "bold-kinetic", eyebrow: "NEW RELEASE", headline: "STILL MODE IS LIVE", body: "Export 4:5 PNGs, LinkedIn PDFs, and chat contact sheets from one pack.", bullets: ["9 carousel grammars + 8 static post types", "Automated DOM contrast and overlap QA"], ctaLabel: "TRY STILL MODE" },
      testimonial: { style_pack: "minimalistic", headline: "We replaced four disconnected tools with one brand-locked pipeline.", author: "Nadia Verma", authorRole: "Head of Growth", rating: 5 },
      "before-after": { style_pack: "paper-collage", headline: "How one workflow changes your week", beforeLabel: "BEFORE", beforeText: "6 hours rebuilding every slide from scratch.", afterLabel: "AFTER", afterText: "1 script generates reel, PDF carousel, and post." },
      event: { style_pack: "blueprint", headline: "Live Studio Walkthrough: Script to Five Posts", eventDate: "THU · DEC 12", eventTime: "4:00 PM UTC · Live Q&A", eventVenue: "Online · Free client workshop", ctaLabel: "RESERVE SEAT" },
      offer: { style_pack: "neon-glow", headline: "Launch Your Brand Pack This Week", body: "Includes custom style card, 8-slide template, and covers.", discountBadge: "30% OFF", promoCode: "STUDIO30", ctaLabel: "CLAIM OFFER" },
    };
    const postPngs: string[] = [];
    for (const type of STATIC_POST_TYPES) {
      const pRes = await renderSinglePost(
        { id: `post_${type.replace(/-/g, "_")}`, client_id: "b6_posts", type, aspect: "1:1", brand_handle: "@rasovate", ...postFixtures[type] } as never,
        { root: ROOT, outRoot: OUT, renderer: r },
      );
      if (!pRes.qa.pass) {
        failures++;
        console.error(`post ${type} QA fail:`, pRes.qa.checks.filter((c) => !c.pass));
      }
      postPngs.push(pRes.png);
    }
    runTools(["--contact", path.join(EV, "ms_b6_static_posts_8types.png"), "--cols", "4", "--thumb-w", "360", ...postPngs]);

    // 4. Render ALL 7 Animated Offer / Black Friday Types (stills + real MP4 on countdown) + contact sheet
    const offerPngs: string[] = [];
    for (const type of ANIMATED_OFFER_TYPES) {
      const oRes = await renderAnimatedOffer(
        {
          id: `offer_${type.replace(/-/g, "_")}`,
          client_id: "b6_offers",
          style_pack: "bold-kinetic",
          type: type as AnimatedOfferType,
          aspect: "4:5",
          duration_s: 4,
          brand_name: "RASOVATE",
          headline:
            type === "countdown"
              ? "BLACK FRIDAY ENDS SOON"
              : type === "low-battery"
              ? "ALMOST OUT OF TIME"
              : type === "spin-to-win"
              ? "SPIN FOR YOUR OFFER"
              : type === "billboard"
              ? "BIGGEST DROP OF THE YEAR"
              : type === "branded-bag"
              ? "YOUR STUDIO BAG IS READY"
              : type === "photo-pile"
              ? "EVERY PACK INCLUDED"
              : "FILL YOUR CREATOR BASKET",
          offerBadge: "40% OFF",
          promoCode: "BF40",
          ctaLabel: "SHOP NOW",
          items: ["Reel Pack", "Carousel Kit", "Cover Suite", "3D Presets"],
        },
        { root: ROOT, outRoot: OUT, renderer: r, renderVideo: type === "countdown" },
      );
      if (!oRes.qa.pass) {
        failures++;
        console.error(`offer ${type} QA fail:`, oRes.qa.checks.filter((c) => !c.pass));
      }
      offerPngs.push(oRes.still_b);
    }
    runTools(["--contact", path.join(EV, "ms_b6_animated_offers_7types.png"), "--cols", "4", "--thumb-w", "360", ...offerPngs]);

    summary.carousel_8slide_qa = carRes.qa.pass;
    summary.carousel_pdf_bytes = fs.statSync(carRes.pdf).size;
    summary.animated_slide_mp4_bytes = fs.statSync(animSlideMp4).size;
    summary.post_1x1_qa = postRes.qa.pass;
    summary.story_9x16_qa = storyRes.qa.pass;
    summary.grammars_rendered = grammarPngs.length;
    summary.static_posts_rendered = postPngs.length;
    summary.animated_offers_rendered = offerPngs.length;
    summary.failures = failures;
    writeJson(path.join(OUT, "summary.json"), summary);
    console.log("B6 STILL PACK SUMMARY:", JSON.stringify(summary, null, 2));
  } finally {
    await r.close();
  }
  process.exit(failures ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
