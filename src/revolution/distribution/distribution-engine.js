// ─────────────────────────────────────────────
//  Distribution Engine – Podcast Version
//  Verteilt monatliches Budget auf Podcasts
//  nach ihren akkumulierten Scores
// ─────────────────────────────────────────────
import { BUDGET_CONFIG, DISTRIBUTION_CONFIG } from '../scoring/scoring-config';
import { e24Round } from '../privacy/e24-rounding';

/**
 * Berechnet den perfekten Sollbetrag pro Podcast.
 *
 * @param {Map<string, bigint>} podcastScores  feedId → akkumulierter Score
 * @returns {Map<string, bigint>}              feedId → TokenAmount
 */
export function calculatePerfectDistribution(podcastScores) {
  const result = new Map();
  let totalScore = BigInt(0);

  for (const score of podcastScores.values()) {
    totalScore += BigInt(Math.round(Number(score)));
  }
  if (totalScore === BigInt(0)) return result;

  const budget = BUDGET_CONFIG.MONTHLY_BUDGET_TOKENS;
  let distributed = BigInt(0);
  const entries = [...podcastScores.entries()];

  for (let i = 0; i < entries.length; i++) {
    const [feedId, score] = entries[i];
    const isLast = i === entries.length - 1;
    let amount;

    if (isLast) {
      amount = budget - distributed;   // Rest → letzter Podcast, garantiert Σ = Budget
    } else {
      // score / totalScore × budget, Integer-Division
      amount = (BigInt(Math.round(Number(score))) * budget) / totalScore;
      amount = e24Round(amount);       // Privacy: E24-Rundung
    }

    result.set(feedId, amount);
    distributed += amount;
  }

  return result;
}

/**
 * Prognose-Modell: Deterministisches 90-Tage-Sliding-Window.
 * Gleiche Eingaben → Gleiche Ausgaben (Multi-Client-Konsens).
 *
 * @param {Array<{weekScore: number, weekIndex: number}>} weeklyData
 *   weekIndex 0 = letzte Woche, 1 = vorletzte Woche, etc.
 * @returns {number} Prognostizierter Score für diesen Monat
 */
export function projectMonthlyScore(weeklyData) {
  if (weeklyData.length === 0) return 0;

  const { WEEK_WEIGHTS } = DISTRIBUTION_CONFIG;
  let weightedSum = 0;
  let totalWeight = 0;

  for (let i = 0; i < Math.min(weeklyData.length, WEEK_WEIGHTS.length); i++) {
    const weight = WEEK_WEIGHTS[i];
    weightedSum += weeklyData[i].weekScore * weight;
    totalWeight += weight;
  }

  const weeklyAvg = totalWeight > 0 ? weightedSum / totalWeight : 0;
  // Hochrechnung auf Monat (4.33 Wochen)
  return weeklyAvg * 4.33;
}

/**
 * Konservativitätsfaktor: Tag 0 → 0%, Tag 90 → 98%
 */
export function conservatismFactor(totalDaysTracked) {
  return Math.min(DISTRIBUTION_CONFIG.CONSERVATISM_RATE * totalDaysTracked, 0.98);
}

/**
 * Monatsende-Korrektur: Gleicht Differenz zwischen Soll und Ist aus.
 *
 * @param {Map<string, bigint>} shouldGet  feedId → Soll-Betrag
 * @param {Map<string, bigint>} alreadyPaid feedId → bereits gezahlte Tokens
 * @returns {Map<string, bigint>} feedId → Nachzahlungsbetrag (kann 0 sein)
 */
export function calculateMonthEndCorrection(shouldGet, alreadyPaid) {
  const corrections = new Map();
  for (const [feedId, should] of shouldGet.entries()) {
    const paid = alreadyPaid.get(feedId) ?? BigInt(0);
    const deficit = should - paid;
    if (deficit > BigInt(0)) {
      corrections.set(feedId, deficit);
    }
  }
  return corrections;
}
