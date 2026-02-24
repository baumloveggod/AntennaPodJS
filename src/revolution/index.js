// ─────────────────────────────────────────────
//  Revolution System – Hauptschnittstelle
//  Verbindet Player → Scoring → Wallet
// ─────────────────────────────────────────────
import { scoreEpisodeSession } from './scoring/scoring-engine';
import { recordEpisodeSession, getWalletStatus, simulatePayout, calculateDistribution } from './wallet/wallet-manager';
import { formatTokenAmount } from './privacy/e24-rounding';

/**
 * Wird aufgerufen wenn eine Episode-Wiedergabe endet oder pausiert wird.
 *
 * @param {Object} episode     - FeedItem-Objekt
 * @param {Object} feed        - Feed-Objekt (für Genres, Titel)
 * @param {Object} playSession - Wiedergabe-Session-Daten
 */
export async function processPlaybackSession(episode, feed, playSession) {
  const episodeData = {
    genres: feed.genres ?? [],
    hasChapters: (episode.chapters?.length ?? 0) > 0,
    hasTranscript: !!episode.transcript,
    hasFundingUrl: !!feed.fundingUrl,
    durationMs: episode.media?.duration ?? 0,
    feedTitle: feed.title,
  };

  const result = scoreEpisodeSession(playSession, episodeData);

  console.log('[Revolution] Score:', result.breakdown);

  await recordEpisodeSession(String(episode.feedId), feed.title, result);

  return result;
}

/**
 * Gibt den aktuellen Wallet-Status zurück (für UI).
 */
export async function getRevolutionStatus() {
  const status = await getWalletStatus();
  const distribution = status.calibrationComplete
    ? await calculateDistribution()
    : null;

  return {
    ...status,
    distribution,
    formatAmount: formatTokenAmount,
  };
}

/**
 * Gibt eine formatierte Übersicht der Podcast-Verteilung.
 */
export async function getDistributionOverview() {
  const distribution = await calculateDistribution();
  const result = [];
  for (const [feedId, tokens] of distribution.entries()) {
    result.push({
      feedId,
      tokens,
      formattedAmount: formatTokenAmount(tokens),
    });
  }
  return result.sort((a, b) => Number(b.tokens - a.tokens));
}
