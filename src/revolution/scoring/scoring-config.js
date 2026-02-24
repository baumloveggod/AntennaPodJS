// ─────────────────────────────────────────────
//  Revolution Scoring Config v1.0.0
//  Portiert vom Firefox Add-on → AntennaPod JS
//  Podcast-spezifische Anpassungen
// ─────────────────────────────────────────────

export const SCORING_CONFIG_VERSION = '1.0.0';

export const CONTENT_TYPE_MULTIPLIERS = {
  EDUCATIONAL:     1.4,   // Bildung, Wissenschaft, Geschichte
  TECHNOLOGY:      1.35,  // Tech, Code, Software
  NEWS:            1.2,   // Nachrichten, Politik
  INTERVIEW:       1.15,  // Interviews, Gespräche
  STORYTELLING:    1.1,   // True Crime, Fiction, Narrative
  GENERAL:         1.0,   // Standard Podcast
  ENTERTAINMENT:   0.85,  // Comedy, Unterhaltung
  SPORTS:          0.8,   // Sport
};

export const INTERACTION_POINTS = {
  ACTIVE_LISTEN_PER_SEC:   1.0,    // Aktives Zuhören
  PASSIVE_LISTEN_PER_SEC:  0.3,    // Hintergrundwiedergabe (geschätzt)
  EPISODE_COMPLETED:       200,    // Episode vollständig gehört
  BOOKMARKED:              150,    // Favorit gesetzt
  SHARED:                  100,    // Geteilt (zukünftig)
  CHAPTER_NAVIGATED:       10,     // In Chapter navigiert
  SPEED_CHANGED:           5,      // Abspielen auf nicht-1x (aktives Engagement)
  SEEKED_BACK:             8,      // Zurückgespult (Inhalt wichtig genug zum Wiederhören)
};

export const QUALITY_FACTORS = {
  NO_ADS_BONUS:            0.15,   // +15% wenn keine Werbung erkannt
  HAS_CHAPTERS_BONUS:      0.1,    // +10% wenn Chapters vorhanden
  HAS_TRANSCRIPT_BONUS:    0.08,   // +8% wenn Transkript verfügbar
  HAS_FUNDING_URL_BONUS:   0.05,   // +5% wenn Podcast Funding anbietet
  SHORT_EPISODE_PENALTY:  -0.1,    // -10% bei < 5 Minuten
  REPEAT_LISTEN_BONUS:     0.1,    // +10% bei Wiederholung (bis zu 5x)
};

export const BUDGET_CONFIG = {
  MONTHLY_BUDGET_TOKENS: BigInt('10000000000000000'),  // 10^16 = 10 EUR
  EUR_PER_TOKEN:         1e-15,
  TOKEN_PER_EUR:         BigInt('1000000000000000'),    // 10^15
  MIN_TRANSACTION:       BigInt(1),
};

export const DISTRIBUTION_CONFIG = {
  CALIBRATION_DAYS:      30,
  PROGNOSIS_WINDOW_DAYS: 90,
  WEEK_WEIGHTS: [0.50, 0.30, 0.15, 0.05],   // Deterministisch!
  CONSERVATISM_RATE:     0.98 / 90,
};

export const PRIVACY_CONFIG = {
  E24_SERIES: [
    1.0, 1.1, 1.2, 1.3, 1.5, 1.6, 1.8, 2.0,
    2.2, 2.4, 2.7, 3.0, 3.3, 3.6, 3.9, 4.3,
    4.7, 5.1, 5.6, 6.2, 6.8, 7.5, 8.2, 9.1, 10.0,
  ],
  BATCH_WINDOW_MS:   6 * 60 * 60 * 1000,    // 6 Stunden
  MIN_BATCH_SIZE:    10,
};

// Podcast-Kategorie → Content-Type-Mapping (iTunes-Genres)
export const GENRE_TO_CONTENT_TYPE = {
  'Technology':        'TECHNOLOGY',
  'Science':           'EDUCATIONAL',
  'Education':         'EDUCATIONAL',
  'History':           'EDUCATIONAL',
  'News':              'NEWS',
  'Politics':          'NEWS',
  'Business':          'NEWS',
  'True Crime':        'STORYTELLING',
  'Fiction':           'STORYTELLING',
  'Society & Culture': 'INTERVIEW',
  'Interview':         'INTERVIEW',
  'Comedy':            'ENTERTAINMENT',
  'Sports':            'SPORTS',
  'Entertainment':     'ENTERTAINMENT',
};
