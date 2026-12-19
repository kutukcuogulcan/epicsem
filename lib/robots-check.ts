import { AI_BOTS, type AiBotRole } from "./ai-bots.ts";
import { isBotAllowed, parseRobotsTxt } from "./robots.ts";

/** Ücretsiz robots.txt / AI botu kontrolü: hangi AI botu bu yola girebilir, ne düzeltilmeli. Saf; test: scripts/check-robots-check.mjs. */

export interface BotRow {
  userAgent: string;
  engine: string;
  role: AiBotRole;
  allowed: boolean;
}
export interface RobotsCheck {
  found: boolean;
  path: string;
  bots: BotRow[];
  /** AI cevaplarını etkileyen (kaynak + canlı okuma) engelli botlar. */
  blockedAnswer: string[];
  blockedTraining: string[];
  sitemaps: string[];
  /** Engelli kaynak/okuma botlarını açan robots.txt satırları (yoksa boş). */
  fix: string;
}

export function checkRobots(text: string | null, path = "/"): RobotsCheck {
  const rules = text ? parseRobotsTxt(text) : [];
  const bots = AI_BOTS.map((b) => ({ userAgent: b.userAgent, engine: b.engine, role: b.role, allowed: text ? isBotAllowed(rules, b.userAgent, path) : true }));
  const blockedAnswer = bots.filter((b) => !b.allowed && b.role !== "training").map((b) => b.userAgent);
  const blockedTraining = bots.filter((b) => !b.allowed && b.role === "training").map((b) => b.userAgent);
  const sitemaps = (text ?? "").split(/\r?\n/).map((l) => /^\s*sitemap\s*:\s*(\S+)/i.exec(l)?.[1]).filter((x): x is string => !!x);
  // Belirli bot bloğu, genel (*) bloğun önüne geçer: botu adıyla açmak yeterli.
  const fix = blockedAnswer.map((ua) => `User-agent: ${ua}\nAllow: /`).join("\n\n");
  return { found: !!text, path, bots, blockedAnswer, blockedTraining, sitemaps, fix };
}
