import { create } from 'zustand';
import * as DB from '../db/database';

// ─── Feed Store ───────────────────────────────────────────────────────────────
export const useFeedStore = create((set, get) => ({
  feeds: [],
  loading: false,
  error: null,

  loadFeeds: async () => {
    set({ loading: true, error: null });
    try {
      const feeds = await DB.getFeedList();
      set({ feeds, loading: false });
    } catch (e) {
      set({ error: e.message, loading: false });
    }
  },

  addFeed: async (feed) => {
    const id = await DB.upsertFeed(feed);
    await get().loadFeeds();
    return id;
  },

  removeFeed: async (feedId) => {
    await DB.deleteFeed(feedId);
    set(s => ({ feeds: s.feeds.filter(f => f.id !== feedId) }));
  },

  updateFeedItems: async (feedId, items) => {
    for (const item of items) {
      await DB.upsertFeedItem(item, feedId);
    }
  },
}));

// ─── Queue Store ──────────────────────────────────────────────────────────────
export const useQueueStore = create((set, get) => ({
  queue: [],

  loadQueue: async () => {
    const queue = await DB.getQueue();
    set({ queue });
  },

  addToQueue: async (item, position = -1) => {
    const pos = position === -1 ? get().queue.length : position;
    await DB.setQueued(item.id, true, pos);
    await get().loadQueue();
  },

  removeFromQueue: async (itemId) => {
    await DB.setQueued(itemId, false, -1);
    set(s => ({ queue: s.queue.filter(i => i.id !== itemId) }));
  },

  reorderQueue: async (from, to) => {
    const queue = [...get().queue];
    const [item] = queue.splice(from, 1);
    queue.splice(to, 0, item);
    // update positions
    for (let i = 0; i < queue.length; i++) {
      await DB.setQueued(queue[i].id, true, i);
    }
    set({ queue });
  },
}));

// ─── Inbox Store ──────────────────────────────────────────────────────────────
export const useInboxStore = create((set) => ({
  inbox: [],
  loadInbox: async () => {
    const inbox = await DB.getInbox();
    set({ inbox });
  },
}));

// ─── Episodes Store ───────────────────────────────────────────────────────────
export const useEpisodesStore = create((set) => ({
  episodes: [],
  loadEpisodes: async (opts) => {
    const episodes = await DB.getAllEpisodes(opts);
    set({ episodes });
  },
}));

// ─── Playback Store ───────────────────────────────────────────────────────────
export const usePlayerStore = create((set, get) => ({
  currentItem: null,
  isPlaying: false,
  position: 0,           // ms
  duration: 0,           // ms
  playbackSpeed: 1.0,
  playerVisible: false,
  playerExpanded: false,
  sleepTimerRemaining: null,

  setCurrentItem: (item) => {
    set({ currentItem: item, playerVisible: true });
    // Globalen Audio-Service sofort starten
    const url = item?.media?.localFileUrl ?? item?.media?.downloadUrl;
    if (url) {
      import('../services/audioService').then(AudioService => {
        AudioService.loadAndPlay(url, item?.media?.position ?? 0);
      });
    }
  },
  setPlaying: (isPlaying) => set({ isPlaying }),
  setPosition: (position) => set({ position }),
  setDuration: (duration) => set({ duration }),
  setPlaybackSpeed: (speed) => set({ playbackSpeed: speed }),
  expandPlayer: () => set({ playerExpanded: true }),
  collapsePlayer: () => set({ playerExpanded: false }),
  hidePlayer: () => set({ playerVisible: false, currentItem: null, isPlaying: false }),

  markCurrentPlayed: async () => {
    const { currentItem } = get();
    if (currentItem?.id) {
      await DB.markItemPlayed(currentItem.id, true);
    }
  },
}));

// ─── Downloads Store ──────────────────────────────────────────────────────────
export const useDownloadStore = create((set, get) => ({
  activeDownloads: {},     // { [itemId]: DownloadRequest }
  completedDownloads: [],

  startDownload: (itemId, request) => {
    set(s => ({ activeDownloads: { ...s.activeDownloads, [itemId]: request } }));
  },

  updateProgress: (itemId, progress, downloadedBytes) => {
    set(s => ({
      activeDownloads: {
        ...s.activeDownloads,
        [itemId]: { ...s.activeDownloads[itemId], progress, downloadedBytes },
      },
    }));
  },

  completeDownload: (itemId) => {
    const req = get().activeDownloads[itemId];
    if (!req) return;
    const { [itemId]: _, ...rest } = get().activeDownloads;
    set(s => ({
      activeDownloads: rest,
      completedDownloads: [{ ...req, status: 'COMPLETED' }, ...s.completedDownloads],
    }));
  },

  cancelDownload: (itemId) => {
    const { [itemId]: _, ...rest } = get().activeDownloads;
    set({ activeDownloads: rest });
  },
}));

// ─── Account Store ────────────────────────────────────────────────────────────
// Hält den eingeloggten Messaging-Account (nach QR-Scan + Registrierung)
export const useAccountStore = create((set) => ({
  // null = nicht angemeldet
  // { groupId, serverUrl, jwt, allowlistToken, websiteSpk, websiteMpk,
  //   encryptionPublicKey, signingPublicKey, registeredAt }
  account: null,
  registrationStatus: 'idle',  // 'idle' | 'scanning' | 'registering' | 'success' | 'error'
  registrationError: null,

  setAccount: (account) => set({ account }),
  clearAccount: () => set({ account: null, registrationStatus: 'idle', registrationError: null }),
  setRegistrationStatus: (status, error = null) =>
    set({ registrationStatus: status, registrationError: error }),
}));

// ─── Settings Store ───────────────────────────────────────────────────────────
export const useSettingsStore = create((set) => ({
  theme: 'dark',          // 'dark' | 'light'
  playbackSpeed: 1.0,
  rewindSeconds: 10,
  fastForwardSeconds: 30,
  autoDownloadEnabled: true,
  downloadOnWifiOnly: true,
  autoDeleteEnabled: false,
  episodeCleanupValue: 5,
  setTheme: (theme) => set({ theme }),
  setPlaybackSpeed: (speed) => set({ playbackSpeed: speed }),
  updateSetting: (key, value) => set({ [key]: value }),
}));
