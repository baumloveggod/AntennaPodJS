import * as SQLite from 'expo-sqlite';

let db = null;

export async function getDb() {
  if (!db) {
    db = await SQLite.openDatabaseAsync('antennapod.db');
    await initSchema();
  }
  return db;
}

async function initSchema() {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS feeds (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      url         TEXT    NOT NULL UNIQUE,
      title       TEXT,
      description TEXT,
      image_url   TEXT,
      author      TEXT,
      language    TEXT,
      link        TEXT,
      last_update INTEGER,
      type        TEXT    DEFAULT 'RSS',
      tags        TEXT    DEFAULT '[]'
    );

    CREATE TABLE IF NOT EXISTS feed_preferences (
      feed_id             INTEGER PRIMARY KEY REFERENCES feeds(id) ON DELETE CASCADE,
      auto_download       INTEGER DEFAULT 1,
      auto_delete_action  TEXT    DEFAULT 'GLOBAL',
      new_episodes_action TEXT    DEFAULT 'ADD_TO_INBOX',
      playback_speed      REAL    DEFAULT -1,
      skip_intro          INTEGER DEFAULT 0,
      skip_outro          INTEGER DEFAULT 0,
      skip_silence        INTEGER DEFAULT 0,
      volume_adaptation   INTEGER DEFAULT 0,
      keep_updated        INTEGER DEFAULT 1,
      username            TEXT,
      password            TEXT
    );

    CREATE TABLE IF NOT EXISTS feed_items (
      id               INTEGER PRIMARY KEY AUTOINCREMENT,
      feed_id          INTEGER NOT NULL REFERENCES feeds(id) ON DELETE CASCADE,
      title            TEXT,
      description      TEXT,
      pub_date         INTEGER,
      link             TEXT,
      image_url        TEXT,
      play_state       INTEGER DEFAULT -1,
      is_queued        INTEGER DEFAULT 0,
      is_favorite      INTEGER DEFAULT 0,
      queue_position   INTEGER DEFAULT -1,
      transcript       TEXT,
      podcast_chapter_url TEXT
    );

    CREATE TABLE IF NOT EXISTS feed_media (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      feed_item_id    INTEGER NOT NULL UNIQUE REFERENCES feed_items(id) ON DELETE CASCADE,
      duration        INTEGER DEFAULT 0,
      position        INTEGER DEFAULT 0,
      size            INTEGER DEFAULT 0,
      mime_type       TEXT,
      download_url    TEXT,
      local_file_url  TEXT,
      is_downloaded   INTEGER DEFAULT 0,
      played_duration INTEGER DEFAULT 0,
      last_played     INTEGER
    );

    CREATE TABLE IF NOT EXISTS chapters (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      feed_item_id INTEGER NOT NULL REFERENCES feed_items(id) ON DELETE CASCADE,
      start        INTEGER,
      title        TEXT,
      link         TEXT,
      image_url    TEXT
    );

    CREATE TABLE IF NOT EXISTS download_log (
      id               INTEGER PRIMARY KEY AUTOINCREMENT,
      feed_item_id     INTEGER REFERENCES feed_items(id),
      url              TEXT,
      dest_file        TEXT,
      title            TEXT,
      status           TEXT,
      progress         REAL    DEFAULT 0,
      downloaded_bytes INTEGER DEFAULT 0,
      total_bytes      INTEGER DEFAULT 0,
      start_time       INTEGER,
      completion_time  INTEGER,
      fail_reason      TEXT
    );

    CREATE TABLE IF NOT EXISTS playback_history (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      feed_item_id INTEGER REFERENCES feed_items(id),
      played_at    INTEGER
    );

    CREATE INDEX IF NOT EXISTS idx_feed_items_feed_id  ON feed_items(feed_id);
    CREATE INDEX IF NOT EXISTS idx_feed_items_queued   ON feed_items(is_queued, queue_position);
    CREATE INDEX IF NOT EXISTS idx_feed_items_state    ON feed_items(play_state);
    CREATE INDEX IF NOT EXISTS idx_feed_items_pub_date ON feed_items(pub_date DESC);
  `);
}

// ─── Feeds ────────────────────────────────────────────────────────────────────

export async function getFeedList() {
  const database = await getDb();
  const rows = await database.getAllAsync(`
    SELECT f.*, fp.auto_download, fp.auto_delete_action, fp.new_episodes_action,
           fp.playback_speed, fp.skip_intro, fp.skip_outro, fp.skip_silence,
           fp.volume_adaptation, fp.keep_updated, fp.username,
           (SELECT COUNT(*) FROM feed_items fi WHERE fi.feed_id = f.id) as item_count
    FROM feeds f
    LEFT JOIN feed_preferences fp ON fp.feed_id = f.id
    ORDER BY f.title COLLATE NOCASE
  `);
  return rows.map(rowToFeed);
}

export async function getFeedById(id) {
  const database = await getDb();
  const row = await database.getFirstAsync(
    `SELECT f.*, fp.auto_download, fp.auto_delete_action, fp.new_episodes_action,
            fp.playback_speed, fp.skip_intro, fp.skip_outro, fp.skip_silence,
            fp.volume_adaptation, fp.keep_updated, fp.username
     FROM feeds f
     LEFT JOIN feed_preferences fp ON fp.feed_id = f.id
     WHERE f.id = ?`, [id]
  );
  return row ? rowToFeed(row) : null;
}

export async function upsertFeed(feed) {
  const database = await getDb();
  const existing = await database.getFirstAsync('SELECT id FROM feeds WHERE url = ?', [feed.url]);
  let feedId = existing?.id;

  if (feedId) {
    await database.runAsync(
      `UPDATE feeds SET title=?, description=?, image_url=?, author=?, language=?,
       link=?, last_update=?, type=?, tags=? WHERE id=?`,
      [feed.title, feed.description, feed.imageUrl, feed.author, feed.language,
       feed.link, feed.lastUpdate, feed.type, JSON.stringify(feed.tags), feedId]
    );
  } else {
    const result = await database.runAsync(
      `INSERT INTO feeds (url, title, description, image_url, author, language, link, last_update, type, tags)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [feed.url, feed.title, feed.description, feed.imageUrl, feed.author,
       feed.language, feed.link, feed.lastUpdate, feed.type, JSON.stringify(feed.tags)]
    );
    feedId = result.lastInsertRowId;
    await database.runAsync(
      `INSERT OR IGNORE INTO feed_preferences (feed_id) VALUES (?)`, [feedId]
    );
  }
  return feedId;
}

export async function deleteFeed(feedId) {
  const database = await getDb();
  await database.runAsync('DELETE FROM feeds WHERE id = ?', [feedId]);
}

// ─── Feed Items ───────────────────────────────────────────────────────────────

export async function getFeedItems(feedId, { limit = 100, offset = 0 } = {}) {
  const database = await getDb();
  const rows = await database.getAllAsync(`
    SELECT fi.*, fm.duration, fm.position, fm.size, fm.mime_type,
           fm.download_url, fm.local_file_url, fm.is_downloaded,
           fm.played_duration, fm.last_played
    FROM feed_items fi
    LEFT JOIN feed_media fm ON fm.feed_item_id = fi.id
    WHERE fi.feed_id = ?
    ORDER BY fi.pub_date DESC
    LIMIT ? OFFSET ?
  `, [feedId, limit, offset]);
  return rows.map(rowToFeedItem);
}

export async function getQueue() {
  const database = await getDb();
  const rows = await database.getAllAsync(`
    SELECT fi.*, fm.duration, fm.position, fm.size, fm.mime_type,
           fm.download_url, fm.local_file_url, fm.is_downloaded,
           fm.played_duration, fm.last_played,
           f.title as feed_title, f.image_url as feed_image_url
    FROM feed_items fi
    LEFT JOIN feed_media fm ON fm.feed_item_id = fi.id
    LEFT JOIN feeds f ON f.id = fi.feed_id
    WHERE fi.is_queued = 1
    ORDER BY fi.queue_position ASC
  `);
  return rows.map(rowToFeedItem);
}

export async function getInbox({ limit = 50 } = {}) {
  const database = await getDb();
  const rows = await database.getAllAsync(`
    SELECT fi.*, fm.duration, fm.position, fm.size, fm.mime_type,
           fm.download_url, fm.local_file_url, fm.is_downloaded,
           fm.played_duration, fm.last_played,
           f.title as feed_title, f.image_url as feed_image_url
    FROM feed_items fi
    LEFT JOIN feed_media fm ON fm.feed_item_id = fi.id
    LEFT JOIN feeds f ON f.id = fi.feed_id
    WHERE fi.play_state = -1
    ORDER BY fi.pub_date DESC
    LIMIT ?
  `, [limit]);
  return rows.map(rowToFeedItem);
}

export async function getAllEpisodes({ limit = 100, offset = 0, playState = null } = {}) {
  const database = await getDb();
  let where = '';
  const params = [];
  if (playState !== null) {
    where = 'WHERE fi.play_state = ?';
    params.push(playState);
  }
  params.push(limit, offset);
  const rows = await database.getAllAsync(`
    SELECT fi.*, fm.duration, fm.position, fm.size, fm.mime_type,
           fm.download_url, fm.local_file_url, fm.is_downloaded,
           fm.played_duration, fm.last_played,
           f.title as feed_title, f.image_url as feed_image_url
    FROM feed_items fi
    LEFT JOIN feed_media fm ON fm.feed_item_id = fi.id
    LEFT JOIN feeds f ON f.id = fi.feed_id
    ${where}
    ORDER BY fi.pub_date DESC
    LIMIT ? OFFSET ?
  `, params);
  return rows.map(rowToFeedItem);
}

export async function upsertFeedItem(item, feedId) {
  const database = await getDb();
  const existing = await database.getFirstAsync(
    'SELECT id FROM feed_items WHERE feed_id = ? AND link = ?', [feedId, item.link]
  );

  let itemId = existing?.id;
  if (itemId) {
    await database.runAsync(
      `UPDATE feed_items SET title=?, description=?, pub_date=?, image_url=?,
       podcast_chapter_url=? WHERE id=?`,
      [item.title, item.description, item.pubDate, item.imageUrl,
       item.podcastIndexChapterUrl, itemId]
    );
  } else {
    const result = await database.runAsync(
      `INSERT INTO feed_items (feed_id, title, description, pub_date, link, image_url,
       play_state, podcast_chapter_url)
       VALUES (?, ?, ?, ?, ?, ?, -1, ?)`,
      [feedId, item.title, item.description, item.pubDate, item.link,
       item.imageUrl, item.podcastIndexChapterUrl]
    );
    itemId = result.lastInsertRowId;
  }

  if (item.media) {
    await upsertFeedMedia({ ...item.media, feedItemId: itemId });
  }
  return itemId;
}

export async function upsertFeedMedia(media) {
  const database = await getDb();
  await database.runAsync(
    `INSERT INTO feed_media (feed_item_id, duration, size, mime_type, download_url)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(feed_item_id) DO UPDATE SET
       duration=excluded.duration, size=excluded.size,
       mime_type=excluded.mime_type, download_url=excluded.download_url`,
    [media.feedItemId, media.duration, media.size, media.mimeType, media.downloadUrl]
  );
}

export async function markItemPlayed(itemId, played = true) {
  const database = await getDb();
  await database.runAsync(
    'UPDATE feed_items SET play_state = ? WHERE id = ?',
    [played ? 1 : 0, itemId]
  );
  if (played) {
    await database.runAsync(
      `INSERT INTO playback_history (feed_item_id, played_at) VALUES (?, ?)`,
      [itemId, Date.now()]
    );
  }
}

export async function updatePlayPosition(mediaId, position, playedDuration) {
  const database = await getDb();
  await database.runAsync(
    `UPDATE feed_media SET position=?, played_duration=?, last_played=? WHERE id=?`,
    [position, playedDuration, Date.now(), mediaId]
  );
}

export async function setQueued(itemId, queued, position = -1) {
  const database = await getDb();
  await database.runAsync(
    'UPDATE feed_items SET is_queued=?, queue_position=? WHERE id=?',
    [queued ? 1 : 0, position, itemId]
  );
}

export async function setFavorite(itemId, favorite) {
  const database = await getDb();
  await database.runAsync(
    'UPDATE feed_items SET is_favorite=? WHERE id=?',
    [favorite ? 1 : 0, itemId]
  );
}

export async function getPlaybackHistory({ limit = 50 } = {}) {
  const database = await getDb();
  const rows = await database.getAllAsync(`
    SELECT fi.*, fm.duration, fm.position, fm.mime_type,
           fm.download_url, fm.local_file_url, fm.is_downloaded,
           f.title as feed_title, f.image_url as feed_image_url,
           ph.played_at
    FROM playback_history ph
    JOIN feed_items fi ON fi.id = ph.feed_item_id
    LEFT JOIN feed_media fm ON fm.feed_item_id = fi.id
    LEFT JOIN feeds f ON f.id = fi.feed_id
    ORDER BY ph.played_at DESC
    LIMIT ?
  `, [limit]);
  return rows.map(rowToFeedItem);
}

// ─── Row Mappers ──────────────────────────────────────────────────────────────

function rowToFeed(row) {
  return {
    id: row.id,
    url: row.url,
    title: row.title ?? '',
    description: row.description ?? '',
    imageUrl: row.image_url,
    author: row.author ?? '',
    language: row.language ?? '',
    link: row.link ?? '',
    lastUpdate: row.last_update,
    type: row.type ?? 'RSS',
    tags: safeJsonParse(row.tags, []),
    itemCount: row.item_count ?? 0,
    preferences: {
      autoDownload: row.auto_download === 1,
      autoDeleteAction: row.auto_delete_action ?? 'GLOBAL',
      newEpisodesAction: row.new_episodes_action ?? 'ADD_TO_INBOX',
      playbackSpeed: row.playback_speed ?? -1,
      skipIntro: row.skip_intro ?? 0,
      skipOutro: row.skip_outro ?? 0,
      skipSilence: row.skip_silence === 1,
      volumeAdaptation: row.volume_adaptation === 1,
      keepUpdated: row.keep_updated !== 0,
      username: row.username,
    },
  };
}

function rowToFeedItem(row) {
  const media = row.download_url ? {
    id: row.media_id,
    feedItemId: row.id,
    duration: row.duration ?? 0,
    position: row.position ?? 0,
    size: row.size ?? 0,
    mimeType: row.mime_type ?? 'audio/mpeg',
    downloadUrl: row.download_url,
    localFileUrl: row.local_file_url,
    isDownloaded: row.is_downloaded === 1,
    playedDuration: row.played_duration ?? 0,
    lastPlayedTime: row.last_played,
  } : null;

  return {
    id: row.id,
    feedId: row.feed_id,
    title: row.title ?? '',
    description: row.description ?? '',
    pubDate: row.pub_date,
    link: row.link ?? '',
    imageUrl: row.image_url,
    playState: row.play_state ?? -1,
    isQueued: row.is_queued === 1,
    isFavorite: row.is_favorite === 1,
    queuePosition: row.queue_position ?? -1,
    podcastIndexChapterUrl: row.podcast_chapter_url,
    feedTitle: row.feed_title,
    feedImageUrl: row.feed_image_url,
    media,
  };
}

function safeJsonParse(str, fallback) {
  try { return JSON.parse(str); } catch { return fallback; }
}
