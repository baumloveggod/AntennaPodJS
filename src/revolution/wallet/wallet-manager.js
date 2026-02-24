import AsyncStorage from '@react-native-async-storage/async-storage';
import { BUDGET_CONFIG } from '../scoring/scoring-config';

const STORAGE_KEY = 'revolution_wallet';

const defaultState = () => ({
  balance: '0',                          // BigInt als String (JSON-kompatibel)
  podcastScores: {},                      // { [feedId]: accumulatedScore }
  podcastPaid: {},                        // { [feedId]: tokensPaidBigIntStr }
  podcastTitles: {},                      // { [feedId]: title }
  firstTrackingDay: null,
  totalDaysTracked: 0,
  calibrationComplete: false,
  transactions: [],                       // letzten 50 Transaktionen
  monthStartDate: null,
  version: '1.0.0',
});

let _state = null;

async function loadState() {
  if (_state) return _state;
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    _state = raw ? { ...defaultState(), ...JSON.parse(raw) } : defaultState();
  } catch {
    _state = defaultState();
  }
  return _state;
}

async function saveState() {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(_state));
}

// ─── Public API ───────────────────────────────────────────────────────────────

export async function getWalletStatus() {
  const state = await loadState();
  return {
    balance: BigInt(state.balance),
    totalDaysTracked: state.totalDaysTracked,
    calibrationComplete: state.calibrationComplete,
    calibrationProgress: Math.min(state.totalDaysTracked / 30, 1),
    podcastCount: Object.keys(state.podcastScores).length,
    monthlyBudget: BUDGET_CONFIG.MONTHLY_BUDGET_TOKENS,
    transactions: state.transactions.slice(0, 20),
  };
}

/**
 * Registriert eine Episode-Session und akkumuliert den Score.
 */
export async function recordEpisodeSession(feedId, feedTitle, scoreResult) {
  const state = await loadState();
  const now = Date.now();

  // Initialisierung
  if (!state.firstTrackingDay) {
    state.firstTrackingDay = now;
    state.monthStartDate = now;
  }

  // Tage berechnen
  const daysSinceStart = Math.floor((now - state.firstTrackingDay) / 86400000);
  state.totalDaysTracked = Math.max(state.totalDaysTracked, daysSinceStart);
  if (daysSinceStart >= 30) state.calibrationComplete = true;

  // Score akkumulieren
  const prevScore = state.podcastScores[feedId] ?? 0;
  state.podcastScores[feedId] = prevScore + scoreResult.score;
  state.podcastTitles[feedId] = feedTitle;

  await saveState();
  return state.totalDaysTracked;
}

/**
 * Monatliche Budget-Verteilung (nach Kalibrierung).
 * Gibt Soll-Beträge pro Podcast zurück (noch keine Zahlung).
 */
export async function calculateDistribution() {
  const { calculatePerfectDistribution } = await import('../distribution/distribution-engine');
  const state = await loadState();

  const scoreMap = new Map();
  for (const [feedId, score] of Object.entries(state.podcastScores)) {
    scoreMap.set(feedId, BigInt(Math.round(score)));
  }

  return calculatePerfectDistribution(scoreMap);
}

/**
 * Simuliert eine Zahlung (für spätere echte Wallet-Integration).
 */
export async function simulatePayout(feedId, tokenAmount) {
  const state = await loadState();
  const prev = BigInt(state.podcastPaid[feedId] ?? '0');
  state.podcastPaid[feedId] = (prev + tokenAmount).toString();

  state.transactions = [
    {
      feedId,
      feedTitle: state.podcastTitles[feedId] ?? feedId,
      amount: tokenAmount.toString(),
      timestamp: Date.now(),
      type: 'PAYOUT',
    },
    ...state.transactions,
  ].slice(0, 50);

  await saveState();
}

/**
 * Monatsreset: Scores und Zahlungen zurücksetzen.
 */
export async function resetMonth() {
  const state = await loadState();
  state.podcastScores = {};
  state.podcastPaid = {};
  state.monthStartDate = Date.now();
  await saveState();
}

export async function clearWallet() {
  _state = defaultState();
  await saveState();
}
