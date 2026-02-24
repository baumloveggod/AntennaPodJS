// ─────────────────────────────────────────────
//  E24 Rounding – verhindert Fingerprinting
//  Portiert 1:1 aus Firefox Add-on
// ─────────────────────────────────────────────
import { PRIVACY_CONFIG } from '../scoring/scoring-config';

const { E24_SERIES } = PRIVACY_CONFIG;

/**
 * Rundet einen BigInt-Token-Betrag auf den nächst-kleineren E24-Wert.
 * Dadurch sind nur 24 Basis-Werte pro Dekade möglich → kein Fingerprinting.
 */
export function e24Round(tokenAmount) {
  if (tokenAmount <= BigInt(0)) return BigInt(0);

  // Finde Größenordnung
  const str = tokenAmount.toString();
  const digits = str.length;
  const magnitude = BigInt(10) ** BigInt(digits - 1);

  // Normalisiere auf [1, 10)
  const normalized = Number(tokenAmount) / Number(magnitude);

  // Finde nächst-kleineren E24-Wert
  let bestE24 = E24_SERIES[0];
  for (const val of E24_SERIES) {
    if (val <= normalized) bestE24 = val;
    else break;
  }

  // Rekonstruiere BigInt
  const result = BigInt(Math.round(bestE24 * 10)) * magnitude / BigInt(10);
  return result;
}

export function tokensToEur(tokens) {
  return Number(tokens) * 1e-15;
}

export function eurToTokens(eur) {
  return BigInt(Math.round(eur * 1e15));
}

export function formatTokenAmount(tokens) {
  const eur = tokensToEur(tokens);
  if (eur < 0.001) return `${Number(tokens)} T`;
  if (eur < 1) return `${(eur * 100).toFixed(3)} ct`;
  return `${eur.toFixed(4)} €`;
}
