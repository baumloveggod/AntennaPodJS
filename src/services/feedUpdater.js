import { fetchAndParseFeed } from './rssParser';
import { useFeedStore, useInboxStore, useQueueStore } from '../store';
import * as DB from '../db/database';

export async function refreshFeed(feed) {
  try {
    const parsed = await fetchAndParseFeed(feed.url);
    const feedId = await DB.upsertFeed({ ...parsed, id: feed.id });
    await useFeedStore.getState().updateFeedItems(feedId, parsed.items);
    return true;
  } catch (e) {
    console.warn('[feedUpdater] refreshFeed error:', e.message);
    return false;
  }
}

export async function refreshAllFeeds() {
  const feeds = useFeedStore.getState().feeds;
  await Promise.allSettled(feeds.map(f => refreshFeed(f)));
  await useFeedStore.getState().loadFeeds();
  await useInboxStore.getState().loadInbox();
  await useQueueStore.getState().loadQueue();
}

export async function subscribeFeed(url) {
  const parsed = await fetchAndParseFeed(url);
  const feedId = await useFeedStore.getState().addFeed(parsed);
  await useFeedStore.getState().updateFeedItems(feedId, parsed.items);
  await useFeedStore.getState().loadFeeds();
  await useInboxStore.getState().loadInbox();
  return feedId;
}
