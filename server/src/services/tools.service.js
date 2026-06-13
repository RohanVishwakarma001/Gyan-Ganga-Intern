import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';

/* Resume & LinkedIn optimizers (blueprint §3.3 / §3.4).
   Zero-config: a deterministic heuristic engine produces an ATS score,
   keyword-gap analysis, and actionable suggestions entirely offline.
   When ANTHROPIC_API_KEY is set, suggestions are upgraded with Claude
   (server-side only — keys never reach the browser). */

export const toolsMode = env.llm.enabled ? `claude (${env.llm.model})` : 'heuristic';

const ACTION_VERBS = [
  'built', 'led', 'shipped', 'designed', 'launched', 'improved', 'increased', 'reduced',
  'automated', 'optimized', 'created', 'developed', 'implemented', 'architected', 'drove',
  'delivered', 'migrated', 'scaled', 'mentored', 'owned',
];

const tokenize = (s) =>
  (s || '')
    .toLowerCase()
    .replace(/[^a-z0-9+#. ]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1);

const STOP = new Set(['the','and','for','with','you','your','our','are','was','that','this','from','have','will','a','an','to','of','in','on','at','as','is','be','or','by']);

function keywordGap(resumeText, targetText) {
  if (!targetText?.trim()) return { matched: [], missing: [] };
  const have = new Set(tokenize(resumeText));
  const want = [...new Set(tokenize(targetText))].filter((w) => !STOP.has(w));
  const matched = want.filter((w) => have.has(w));
  const missing = want.filter((w) => !have.has(w)).slice(0, 15);
  return { matched, missing };
}

/* ── Resume heuristic ─────────────────────────────────────── */
export function analyzeResumeHeuristic({ resumeText, targetRole = '', jobDescription = '' }) {
  const text = resumeText || '';
  const words = tokenize(text);
  const wordCount = words.length;
  const lower = text.toLowerCase();

  const checks = [];
  const add = (label, ok, hint) => checks.push({ label, ok, hint });

  const hasNumbers = /\d+%|\$\d|\b\d{2,}\b/.test(text);
  const verbsUsed = ACTION_VERBS.filter((v) => lower.includes(v));
  const hasEmail = /[\w.+-]+@[\w-]+\.[\w.-]+/.test(text);
  const hasContactLinks = /(linkedin\.com|github\.com|https?:\/\/)/i.test(text);
  const sections = ['experience', 'education', 'skills', 'project'].filter((s) => lower.includes(s));
  const bulletDensity = (text.match(/[•\-\*]/g) || []).length;

  add('Contact & email present', hasEmail, 'Add a professional email near the top.');
  add('Profile links (LinkedIn/GitHub)', hasContactLinks, 'Link your LinkedIn and GitHub/portfolio.');
  add('Quantified impact', hasNumbers, 'Add metrics — %, ₹/$ amounts, counts — to show impact.');
  add('Strong action verbs', verbsUsed.length >= 4, 'Start bullets with verbs like "led", "shipped", "reduced".');
  add('Core sections present', sections.length >= 3, 'Include Experience, Education, Skills and Projects.');
  add('Reasonable length', wordCount >= 150 && wordCount <= 900, 'Aim for ~1 page (≈300–600 words) for early career.');
  add('Bulleted achievements', bulletDensity >= 4, 'Use concise bullet points, not paragraphs.');

  const gap = keywordGap(text, `${targetRole} ${jobDescription}`);

  // Score: 60% checks, 40% keyword coverage (if a target is given).
  const checkScore = checks.filter((c) => c.ok).length / checks.length;
  const totalWanted = gap.matched.length + gap.missing.length;
  const kwScore = totalWanted ? gap.matched.length / totalWanted : checkScore;
  const atsScore = Math.round((totalWanted ? checkScore * 0.6 + kwScore * 0.4 : checkScore) * 100);

  const suggestions = {
    summary:
      atsScore >= 80
        ? 'Strong resume. Tighten remaining gaps and tailor keywords per application.'
        : atsScore >= 60
          ? 'Solid base. A few targeted fixes will lift your ATS score meaningfully.'
          : 'Needs work — focus on quantified impact, keywords and clear sections.',
    formattingChecks: checks,
    missingKeywords: gap.missing,
    matchedKeywords: gap.matched.slice(0, 15),
    actionVerbFeedback:
      verbsUsed.length >= 4
        ? `Good use of action verbs (${verbsUsed.slice(0, 6).join(', ')}).`
        : 'Rewrite bullets to begin with strong action verbs.',
    bulletRewrites: [
      'Before: "Responsible for the website." → After: "Built and shipped a responsive React site, cutting load time 40%."',
      'Before: "Worked on a team project." → After: "Led a 4-person team to deliver an internship portal used by 200+ students."',
    ],
    targeting: targetRole
      ? `Tailored against "${targetRole}". Weave the missing keywords into Experience/Skills naturally.`
      : 'Add a target role or job description to get keyword-gap analysis.',
  };

  return { atsScore, suggestions };
}

/* ── LinkedIn heuristic ───────────────────────────────────── */
export function analyzeLinkedinHeuristic({ headline = '', about = '', experience = '', targetRole = '' }) {
  const checks = [];
  const add = (label, ok, hint) => checks.push({ label, ok, hint });

  add('Headline length', headline.length >= 40 && headline.length <= 220, 'Use ~120 chars: role + value + keywords.');
  add('Headline has keywords', !!targetRole && headline.toLowerCase().includes(targetRole.toLowerCase().split(' ')[0] || '###'), 'Include your target role keyword in the headline.');
  add('About section present', about.length >= 200, 'Write a 3–5 sentence About with a hook and a call to action.');
  add('Experience detail', experience.length >= 100, 'Add 2–3 quantified bullets per role.');

  const gap = keywordGap(`${headline} ${about} ${experience}`, targetRole);
  const completeness = Math.round((checks.filter((c) => c.ok).length / checks.length) * 100);

  const role = targetRole || 'your target role';
  const suggestions = {
    rewrittenHeadline: `${targetRole || 'Aspiring Professional'} | Building real-world projects | Open to internships`,
    improvedAbout:
      `Driven ${role} focused on shipping practical, measurable results. ` +
      `Recently completed project-based work through GYAN GANGA, turning briefs into delivered features. ` +
      `Looking to contribute to ambitious teams — let's connect.`,
    recommendations: [
      'Add a banner image that reflects your field.',
      'Pin 2–3 Featured items (projects, certificates).',
      'List 5+ relevant skills and request endorsements.',
      'Set the headline to lead with your role + a value statement.',
    ],
    completenessChecklist: checks,
    missingKeywords: gap.missing,
    engagementTips: [
      'Post 1–2 build-in-public updates per week.',
      'Comment thoughtfully on 3 posts in your niche daily.',
      'Share your GYAN GANGA certificate when issued.',
    ],
  };

  return { score: completeness, suggestions };
}

/* ── Optional Claude upgrade ──────────────────────────────── */
async function callClaude(system, userPrompt) {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': env.llm.apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: env.llm.model,
      max_tokens: 1200,
      system,
      messages: [{ role: 'user', content: userPrompt }],
    }),
  });
  if (!res.ok) throw new Error(`Anthropic API ${res.status}`);
  const data = await res.json();
  const text = data.content?.map((c) => c.text).join('') || '';
  try {
    const json = text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1);
    return JSON.parse(json);
  } catch {
    return { note: text };
  }
}

export async function optimizeResume(input) {
  const base = analyzeResumeHeuristic(input);
  if (!env.llm.enabled) return base;
  try {
    const ai = await callClaude(
      'You are an expert technical resume reviewer. Return ONLY compact JSON with keys: summary, missingKeywords (array), bulletRewrites (array), targeting (string).',
      `Target role: ${input.targetRole || 'n/a'}\nJob description: ${input.jobDescription || 'n/a'}\nResume:\n${input.resumeText}`,
    );
    return { atsScore: base.atsScore, suggestions: { ...base.suggestions, ...ai, engine: 'claude' } };
  } catch (e) {
    logger.warn('LLM resume optimize failed, using heuristic:', e.message);
    return base;
  }
}

export async function optimizeLinkedin(input) {
  const base = analyzeLinkedinHeuristic(input);
  if (!env.llm.enabled) return base;
  try {
    const ai = await callClaude(
      'You are a LinkedIn branding expert. Return ONLY compact JSON with keys: rewrittenHeadline, improvedAbout, recommendations (array), engagementTips (array).',
      `Target role: ${input.targetRole || 'n/a'}\nHeadline: ${input.headline}\nAbout: ${input.about}\nExperience: ${input.experience}`,
    );
    return { score: base.score, suggestions: { ...base.suggestions, ...ai, engine: 'claude' } };
  } catch (e) {
    logger.warn('LLM linkedin optimize failed, using heuristic:', e.message);
    return base;
  }
}
