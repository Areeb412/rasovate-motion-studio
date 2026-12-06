// Style card compiler (B3, doc 30 s4.2):
// Human-readable `packs/<id>/card.md` (what it suits / the look / how it moves / never)
// compiles to `pack.json`, `tokens.json`, `motion.json`, `never.json`, and `prompt.md` (usable as a Codex prompt).
import fs from "node:fs";
import path from "node:path";
import { Pack, Tokens, Motion, Never } from "./types";
import { lintPackNever } from "./never_lint";

export type CompiledCard = {
  pack: Pack;
  tokens: Tokens;
  motion: Motion;
  never: Never;
  promptMd: string;
};

const kv = (lines: string[]): Record<string, string> => {
  const out: Record<string, string> = {};
  for (const raw of lines) {
    const m = raw.match(/^\s*[-*]\s*([a-zA-Z0-9_.-]+)\s*:\s*(.+?)\s*$/);
    if (m) out[m[1].toLowerCase()] = m[2].replace(/^`(.+)`$/, "$1").trim();
  }
  return out;
};

const list = (s: string | undefined): string[] =>
  (s ?? "")
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);

const bool = (s: string | undefined, def: boolean): boolean => {
  if (s === undefined) return def;
  return /^(true|yes|on|1)$/i.test(s.trim());
};

const num = (s: string | undefined, def: number): number => {
  if (s === undefined) return def;
  const v = Number(s.trim());
  if (!Number.isFinite(v)) throw new Error(`invalid number: "${s}"`);
  return v;
};

function sections(md: string): { title: string; body: Record<string, string[]> } {
  const lines = md.replace(/\r\n/g, "\n").split("\n");
  let title = "";
  let current = "_top";
  const body: Record<string, string[]> = { _top: [] };
  for (const line of lines) {
    const h1 = line.match(/^#\s+(.+?)\s*$/);
    if (h1 && !title) {
      title = h1[1].trim();
      continue;
    }
    const h2 = line.match(/^##\s+(.+?)\s*$/);
    if (h2) {
      current = h2[1].trim().toLowerCase();
      body[current] = body[current] ?? [];
      continue;
    }
    body[current].push(line);
  }
  return { title, body };
}

export function buildPromptMd(pack: Pack): string {
  const t = pack.tokens;
  const m = pack.motion;
  const neverActive = [
    pack.never.crossfade && "no crossfades or dissolves",
    pack.never.particles && "no particles",
    pack.never.cameraShake && "no camera shake",
    pack.never.lensFlare && "no lens flares",
    pack.never.glowGridFloor && "no glowing grid floors",
    pack.never.textInCorners && "no text in corners",
    pack.never.neon && "no neon glows",
    ...pack.never.extra,
  ].filter(Boolean) as string[];

  return [
    `# Style Prompt: ${pack.name} (\`${pack.id}\` v${pack.version})`,
    "",
    "Use this style card when planning or building Remotion scenes in Motion Studio.",
    "",
    "## What it suits",
    pack.suits,
    "",
    "## The look",
    `- Palette: bg \`${t.colors.bg}\`${t.colors.bg2 ? ` / bg2 \`${t.colors.bg2}\`` : ""}, ink \`${t.colors.ink}\`, muted \`${t.colors.muted}\`, accent \`${t.colors.accent}\`${t.colors.accentText ? ` (text \`${t.colors.accentText}\`)` : ""}, accent2 \`${t.colors.accent2}\`, surface \`${t.colors.surface}\`, soft \`${t.colors.soft}\` / \`${t.colors.soft2}\``,
    `- Typography: display \`${t.fonts.display}\` (${t.type.headline}px / hook ${t.type.headlineHook}px, weight ${t.type.weight}, uppercase=${t.type.uppercase}), body \`${t.fonts.body}\`, emphasis \`${t.fonts.emphasis}\` (italic=${t.emphasis.italic}, useEmphasisFont=${t.emphasis.useEmphasisFont}, underline=${t.emphasis.underline}), mono \`${t.fonts.mono}\``,
    `- Surface & geometry: radius ${t.radius}px, stroke ${t.stroke}px, texture \`${t.texture}\`, decor=${t.decor}, shadow \`${t.shadow}\``,
    `- Layouts: ${pack.layouts.join(", ")}`,
    `- Parts (${pack.parts.length}): ${pack.parts.join(", ")}`,
    pack.imageStyle ? `- Image prompt lock (when image_gen is on, no text): ${pack.imageStyle}` : "",
    "",
    "## How it moves",
    `- Entry: \`${m.entry}\` · spring damping ${m.spring.damping}, stiffness ${m.spring.stiffness}, mass ${m.spring.mass}`,
    `- Transitions: ${m.transitions.join(", ")} (${m.transitionFrames} frames) · stagger ${m.stagger} frames · camera push ${m.cameraPush} · bounce moments <= ${m.bounceMoments}`,
    "",
    "## Never",
    ...neverActive.map((r) => `- ${r}`),
    "",
    "## Rules",
    "- Grounded text only: every word on screen must come from the script, brand kit, or structured data.",
    "- Keep important content inside safe zones (clear of caption band and platform UI).",
    "- Deterministic Remotion frames: seeded randomness only, no network calls, local OFL fonts.",
    "",
  ]
    .filter((l, i, arr) => !(l === "" && arr[i - 1] === ""))
    .join("\n");
}

export function compileCard(md: string): CompiledCard {
  const { title, body } = sections(md);
  const top = kv(body._top ?? []);
  const suitsLines = (body["what it suits"] ?? []).map((l) => l.trim()).filter((l) => l && !l.startsWith("-"));
  const suits = top.suits ?? suitsLines.join(" ");
  const look = kv(body["the look"] ?? []);
  const mov = kv(body["how it moves"] ?? []);
  const nev = kv(body["never"] ?? []);
  const extraNever = (body["never"] ?? [])
    .filter((l) => /^\s*[-*]\s+/.test(l) && !/^\s*[-*]\s*[a-zA-Z0-9_.-]+\s*:/.test(l))
    .map((l) => l.replace(/^\s*[-*]\s+/, "").trim());

  const tokens = Tokens.parse({
    colors: {
      bg: look.bg,
      ...(look.bg2 ? { bg2: look.bg2 } : {}),
      ink: look.ink,
      muted: look.muted,
      accent: look.accent,
      accent2: look.accent2,
      surface: look.surface,
      soft: look.soft,
      soft2: look.soft2,
      ...(look.accenttext ? { accentText: look.accenttext } : {}),
    },
    fonts: {
      display: look.font_display ?? look.display ?? "Inter",
      body: look.font_body ?? look.body ?? "Inter",
      emphasis: look.font_emphasis ?? look.emphasis ?? "Instrument Serif",
      mono: look.font_mono ?? look.mono ?? "JetBrains Mono",
    },
    type: {
      headline: num(look.headline, 84),
      headlineHook: num(look.headline_hook ?? look.headlinehook, 108),
      label: num(look.label, 38),
      minText: num(look.min_text ?? look.mintext, 32),
      weight: num(look.weight, 800),
      letterSpacing: num(look.letter_spacing ?? look.letterspacing, -1),
      uppercase: bool(look.uppercase, false),
    },
    radius: num(look.radius, 24),
    shadow: look.shadow ?? "none",
    stroke: num(look.stroke, 0),
    emphasis: {
      italic: bool(look.emphasis_italic ?? look.italic, false),
      useEmphasisFont: bool(look.emphasis_font ?? look.useemphasisfont, false),
      underline: bool(look.emphasis_underline ?? look.underline, false),
    },
    texture: (look.texture ?? "none") as Tokens["texture"],
    decor: bool(look.decor, true),
  });

  const motion = Motion.parse({
    entry: (mov.entry ?? "rise") as Motion["entry"],
    spring: {
      damping: num(mov.damping, 16),
      stiffness: num(mov.stiffness, 160),
      mass: num(mov.mass, 0.8),
    },
    transitions: list(mov.transitions ?? "slide-up, cut"),
    transitionFrames: num(mov.transition_frames ?? mov.transitionframes, 8),
    cameraPush: num(mov.camera_push ?? mov.camerapush, 0.03),
    stagger: num(mov.stagger, 4),
    bounceMoments: num(mov.bounce_moments ?? mov.bouncemoments, 1),
  });

  const never = Never.parse({
    crossfade: bool(nev.crossfade, true),
    particles: bool(nev.particles, true),
    cameraShake: bool(nev.camera_shake ?? nev.camerashake, true),
    lensFlare: bool(nev.lens_flare ?? nev.lensflare, true),
    glowGridFloor: bool(nev.glow_grid_floor ?? nev.glowgridfloor, true),
    textInCorners: bool(nev.text_in_corners ?? nev.textincorners, true),
    neon: bool(nev.neon, top.family !== "glow"),
    extra: [...list(nev.extra), ...extraNever],
  });

  const pack = Pack.parse({
    id: top.id,
    version: top.version ?? "1.0.0",
    name: top.name ?? title,
    family: top.family,
    suits,
    tokens,
    motion,
    never,
    layouts: list(top.layouts ?? look.layouts ?? "hook-center, hero-top, list-top"),
    parts: list(top.parts),
    ...(top.image_style ?? look.image_style ? { imageStyle: top.image_style ?? look.image_style } : {}),
  });

  const lint = lintPackNever(pack);
  if (!lint.ok) throw new Error(`style card "${pack.id}" failed never-lint: ${lint.errors.join("; ")}`);

  return { pack, tokens, motion, never, promptMd: buildPromptMd(pack) };
}

export function compileCardDir(dir: string): CompiledCard {
  const mdPath = path.join(dir, "card.md");
  if (!fs.existsSync(mdPath)) throw new Error(`missing card.md in ${dir}`);
  const compiled = compileCard(fs.readFileSync(mdPath, "utf8"));
  fs.writeFileSync(path.join(dir, "pack.json"), JSON.stringify(compiled.pack, null, 2) + "\n");
  fs.writeFileSync(path.join(dir, "tokens.json"), JSON.stringify(compiled.tokens, null, 2) + "\n");
  fs.writeFileSync(path.join(dir, "motion.json"), JSON.stringify(compiled.motion, null, 2) + "\n");
  fs.writeFileSync(path.join(dir, "never.json"), JSON.stringify(compiled.never, null, 2) + "\n");
  fs.writeFileSync(path.join(dir, "prompt.md"), compiled.promptMd);
  return compiled;
}
