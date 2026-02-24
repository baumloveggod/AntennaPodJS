// ─────────────────────────────────────────────
//  Revolution Scoring Engine – Podcast Version
//  Deterministisch: gleiche Eingaben → gleiche Ausgaben
// ─────────────────────────────────────────────
import {
  CONTENT_TYPE_MULTIPLIERS,
  INTERACTION_POINTS,
  QUALITY_FACTORS,
  GENRE_TO_CONTENT_TYPE,
} from './scoring-config';

/**
 * Berechnet den Score einer Podcast-Episode-Session.
 *
 * @param {Object} session
 *   activeTimeMs      - Zeit aktiv zugehört (ms)
 *   passiveTimeMs     - Hintergrundzeit (ms)
 *   completed         - Episode vollständig gehört
 *   bookmarked        - Favorit gesetzt
 *   chapterNavigations - Anzahl Chapter-Sprünge
 *   seekedBack        - Anzahl Rückspulungen
 *   speedChanged      - Hat Speed geändert
 *   repeatCount       - Wie oft bereits gehört (0 = erster Besuch)
 *
 * @param {Object} episodeData
 *   genres            - Array<string> (iTunes-Genres)
 *   hasChapters       - boolean
 *   hasTranscript     - boolean
 *   hasFundingUrl     - boolean
 *   durationMs        - Gesamtdauer ms
 *   feedTitle         - Podcast-Name
 *
 * @returns {{ score: number, breakdown: Object }}
 */
export function scoreEpisodeSession(session, episodeData) {
  // 1. Base Score aus Interaktion
  const activeSecs   = session.activeTimeMs / 1000;
  const passiveSecs  = session.passiveTimeMs / 1000;

  let baseScore = 0;
  baseScore += activeSecs  * INTERACTION_POINTS.ACTIVE_LISTEN_PER_SEC;
  baseScore += passiveSecs * INTERACTION_POINTS.PASSIVE_LISTEN_PER_SEC;
  if (session.completed)          baseScore += INTERACTION_POINTS.EPISODE_COMPLETED;
  if (session.bookmarked)         baseScore += INTERACTION_POINTS.BOOKMARKED;
  if (session.chapterNavigations) baseScore += session.chapterNavigations * INTERACTION_POINTS.CHAPTER_NAVIGATED;
  if (session.seekedBack)         baseScore += session.seekedBack * INTERACTION_POINTS.SEEKED_BACK;
  if (session.speedChanged)       baseScore += INTERACTION_POINTS.SPEED_CHANGED;

  // 2. Content-Type-Multiplikator
  const contentType = detectContentType(episodeData.genres ?? []);
  const contentMultiplier = CONTENT_TYPE_MULTIPLIERS[contentType] ?? 1.0;

  // 3. Qualitätsfaktoren (additiv auf Multiplikator)
  let qualityFactor = 1.0;
  if (episodeData.hasChapters)    qualityFactor += QUALITY_FACTORS.HAS_CHAPTERS_BONUS;
  if (episodeData.hasTranscript)  qualityFactor += QUALITY_FACTORS.HAS_TRANSCRIPT_BONUS;
  if (episodeData.hasFundingUrl)  qualityFactor += QUALITY_FACTORS.HAS_FUNDING_URL_BONUS;

  // Kurze Episode < 5 Minuten
  const durationMin = (episodeData.durationMs ?? 0) / 60000;
  if (durationMin > 0 && durationMin < 5) qualityFactor += QUALITY_FACTORS.SHORT_EPISODE_PENALTY;

  // Wiederholung (max 5x → +50%)
  const repeatBonus = Math.min(session.repeatCount ?? 0, 5) * QUALITY_FACTORS.REPEAT_LISTEN_BONUS;
  qualityFactor += repeatBonus;

  // 4. Finaler Score
  const finalScore = baseScore * contentMultiplier * qualityFactor;

  return {
    score: Math.round(finalScore),
    breakdown: {
      baseScore: Math.round(baseScore),
      contentType,
      contentMultiplier,
      qualityFactor: Math.round(qualityFactor * 100) / 100,
      repeatBonus,
      finalScore: Math.round(finalScore),
    },
  };
}

function detectContentType(genres) {
  for (const genre of genres) {
    if (GENRE_TO_CONTENT_TYPE[genre]) return GENRE_TO_CONTENT_TYPE[genre];
  }
  // Fallback: keyword matching
  const joined = genres.join(' ').toLowerCase();
  if (/tech|software|code|program/.test(joined)) return 'TECHNOLOGY';
  if (/science|educ|learn|history/.test(joined)) return 'EDUCATIONAL';
  if (/news|politic|current/.test(joined))        return 'NEWS';
  if (/crime|story|fiction|narrative/.test(joined)) return 'STORYTELLING';
  if (/comedy|humor|funny/.test(joined))          return 'ENTERTAINMENT';
  if (/sport/.test(joined))                        return 'SPORTS';
  return 'GENERAL';
}
