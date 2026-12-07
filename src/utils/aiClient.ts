import { Interview } from '../types';
import { formatDate } from './dates';

export interface OfferDraftParams {
  candidateName: string;
  role: string;
  department: string;
  location: string;
  offeredCtcLpa: number;
  joiningDate: string;
  companyName: string;
}

export function buildStaticOfferBody(params: OfferDraftParams): string {
  return [
    `We are pleased to offer you the position of ${params.role} in our ${params.department} team at ${params.companyName}, based in ${params.location}. Your leadership and domain experience stood out throughout our evaluation process, and we believe you will make an immediate impact.`,
    `Your total annual Cost to Company (CTC) will be INR ${params.offeredCtcLpa.toFixed(1)} LPA, structured in accordance with standard company compensation and benefits policies. Your expected start date is ${formatDate(params.joiningDate)}, subject to standard background verification.`,
    `Please review this offer and confirm your acceptance before the joining date. We look forward to welcoming you to ${params.companyName}.`,
  ].join('\n\n');
}

export async function generateOfferBodyWithAi(
  params: OfferDraftParams
): Promise<{ text: string; usedFallback: boolean }> {
  try {
    const res = await fetch('/api/ai/offer-letter', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    if (!res.ok) {
      return { text: buildStaticOfferBody(params), usedFallback: true };
    }
    const data = (await res.json()) as { text?: string };
    if (!data.text) {
      return { text: buildStaticOfferBody(params), usedFallback: true };
    }
    return { text: data.text, usedFallback: false };
  } catch {
    return { text: buildStaticOfferBody(params), usedFallback: true };
  }
}

export function buildStaticInterviewSummary(
  candidateName: string,
  interviews: Interview[]
): string[] {
  const completed = interviews.filter(
    (i) => i.rating !== undefined || i.comments
  );
  if (completed.length === 0) {
    return [
      `${candidateName} has ${interviews.length} scheduled interview(s) with feedback pending.`,
      `No numeric evaluation ratings have been recorded yet.`,
      `Follow up with assigned interviewers to complete debrief notes before advancing.`,
    ];
  }

  const ratings = completed
    .map((i) => i.rating)
    .filter((r): r is number => typeof r === 'number');
  const avg =
    ratings.length > 0
      ? (ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1)
      : 'N/A';

  const latestComment =
    completed.find((i) => i.comments)?.comments ||
    'Evaluation notes emphasize domain alignment and structured communication.';
  const recs = Array.from(
    new Set(completed.map((i) => i.recommendation).filter(Boolean))
  );

  return [
    `Across ${completed.length} evaluated round(s), ${candidateName} achieved an average rating of ${avg}/5.0.`,
    `Panel observations highlight: "${latestComment}"`,
    `Current panel recommendation(s): ${
      recs.length > 0 ? recs.join(', ') : 'Pending final recommendation'
    }.`,
  ];
}

export async function summarizeInterviewsWithAi(
  candidateName: string,
  role: string,
  interviews: Interview[]
): Promise<{ bullets: string[]; usedFallback: boolean }> {
  try {
    const res = await fetch('/api/ai/interview-summary', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ candidateName, role, interviews }),
    });
    if (!res.ok) {
      return {
        bullets: buildStaticInterviewSummary(candidateName, interviews),
        usedFallback: true,
      };
    }
    const data = (await res.json()) as { text?: string };
    if (!data.text) {
      return {
        bullets: buildStaticInterviewSummary(candidateName, interviews),
        usedFallback: true,
      };
    }
    const lines = data.text
      .split('\n')
      .map((l) => l.replace(/^[-*•]\s*/, '').trim())
      .filter(Boolean)
      .slice(0, 3);
    if (lines.length === 0) {
      return {
        bullets: buildStaticInterviewSummary(candidateName, interviews),
        usedFallback: true,
      };
    }
    return { bullets: lines, usedFallback: false };
  } catch {
    return {
      bullets: buildStaticInterviewSummary(candidateName, interviews),
      usedFallback: true,
    };
  }
}
