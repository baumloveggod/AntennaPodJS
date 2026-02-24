// ─────────────────────────────────────────────
//  AntennaPod JS – Data Models
// ─────────────────────────────────────────────

export const PlayState = {
  NEW: -1,
  UNPLAYED: 0,
  PLAYED: 1,
};

export const AutoDeleteAction = {
  GLOBAL: 'GLOBAL',
  ALWAYS: 'ALWAYS',
  NEVER: 'NEVER',
};

export const NewEpisodesAction = {
  ADD_TO_INBOX: 'ADD_TO_INBOX',
  ADD_TO_QUEUE: 'ADD_TO_QUEUE',
  NOTHING: 'NOTHING',
};

export function createFeed(data = {}) {
  return {
    id: data.id ?? null,
    url: data.url ?? '',
    title: data.title ?? '',
    description: data.description ?? '',
    imageUrl: data.imageUrl ?? null,
    author: data.author ?? '',
    language: data.language ?? '',
    link: data.link ?? '',
    lastUpdate: data.lastUpdate ?? null,
    type: data.type ?? 'RSS',
    preferences: createFeedPreferences(data.preferences),
    tags: data.tags ?? [],
    itemCount: data.itemCount ?? 0,
  };
}

export function createFeedPreferences(data = {}) {
  return {
    autoDownload: data.autoDownload ?? true,
    autoDeleteAction: data.autoDeleteAction ?? AutoDeleteAction.GLOBAL,
    newEpisodesAction: data.newEpisodesAction ?? NewEpisodesAction.ADD_TO_INBOX,
    playbackSpeed: data.playbackSpeed ?? -1,        // -1 = global
    skipIntro: data.skipIntro ?? 0,
    skipOutro: data.skipOutro ?? 0,
    skipSilence: data.skipSilence ?? false,
    volumeAdaptation: data.volumeAdaptation ?? false,
    username: data.username ?? null,
    password: data.password ?? null,
    tags: data.tags ?? [],
    keepUpdated: data.keepUpdated ?? true,
  };
}

export function createFeedItem(data = {}) {
  return {
    id: data.id ?? null,
    feedId: data.feedId ?? null,
    title: data.title ?? '',
    description: data.description ?? '',
    pubDate: data.pubDate ?? null,
    link: data.link ?? '',
    imageUrl: data.imageUrl ?? null,
    playState: data.playState ?? PlayState.NEW,
    isQueued: data.isQueued ?? false,
    isFavorite: data.isFavorite ?? false,
    chapters: data.chapters ?? [],
    transcript: data.transcript ?? null,
    media: data.media ? createFeedMedia(data.media) : null,
    podcastIndexChapterUrl: data.podcastIndexChapterUrl ?? null,
  };
}

export function createFeedMedia(data = {}) {
  return {
    id: data.id ?? null,
    feedItemId: data.feedItemId ?? null,
    duration: data.duration ?? 0,          // ms
    position: data.position ?? 0,          // ms
    size: data.size ?? 0,                  // bytes
    mimeType: data.mimeType ?? 'audio/mpeg',
    downloadUrl: data.downloadUrl ?? '',
    localFileUrl: data.localFileUrl ?? null,
    isDownloaded: data.isDownloaded ?? false,
    playedDuration: data.playedDuration ?? 0,
    lastPlayedTime: data.lastPlayedTime ?? null,
  };
}

export function createChapter(data = {}) {
  return {
    start: data.start ?? 0,    // ms
    title: data.title ?? '',
    link: data.link ?? null,
    imageUrl: data.imageUrl ?? null,
  };
}

export function createDownloadRequest(data = {}) {
  return {
    id: data.id ?? null,
    feedItemId: data.feedItemId ?? null,
    url: data.url ?? '',
    destFile: data.destFile ?? '',
    title: data.title ?? '',
    status: data.status ?? 'PENDING',   // PENDING | RUNNING | COMPLETED | FAILED | CANCELLED
    progress: data.progress ?? 0,
    downloadedBytes: data.downloadedBytes ?? 0,
    totalBytes: data.totalBytes ?? 0,
    startTime: data.startTime ?? null,
    completionTime: data.completionTime ?? null,
    failReason: data.failReason ?? null,
  };
}
