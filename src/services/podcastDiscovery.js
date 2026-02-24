// ─────────────────────────────────────────────
//  Podcast Discovery (iTunes + Podcast Index)
// ─────────────────────────────────────────────

export async function searchITunes(query) {
  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&media=podcast&entity=podcast&limit=25`;
  const res = await fetch(url);
  const json = await res.json();
  return (json.results ?? []).map(item => ({
    title: item.collectionName ?? '',
    author: item.artistName ?? '',
    imageUrl: item.artworkUrl600 ?? item.artworkUrl100 ?? null,
    feedUrl: item.feedUrl ?? null,
    trackCount: item.trackCount ?? 0,
    genres: item.genres ?? [],
    itunesId: item.collectionId,
  }));
}

export async function searchPodcastIndex(query) {
  // Public API – no key required for basic search
  const url = `https://api.podcastindex.org/api/1.0/search/byterm?q=${encodeURIComponent(query)}&max=25`;
  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'AntennaPodJS/1.0',
        'X-Auth-Key': '',
        'X-Auth-Date': '',
        Authorization: '',
      },
    });
    const json = await res.json();
    return (json.feeds ?? []).map(f => ({
      title: f.title ?? '',
      author: f.author ?? '',
      imageUrl: f.artwork ?? f.image ?? null,
      feedUrl: f.url ?? null,
      description: f.description ?? '',
      episodeCount: f.episodeCount ?? 0,
    }));
  } catch {
    return [];
  }
}

export async function getITunesTopCharts(limit = 25) {
  const url = `https://rss.applemarketingtools.com/api/v2/us/podcasts/top/${limit}/podcasts.json`;
  try {
    const res = await fetch(url);
    const json = await res.json();
    return (json.feed?.results ?? []).map(r => ({
      title: r.name ?? '',
      author: r.artistName ?? '',
      imageUrl: r.artworkUrl100 ?? null,
      itunesId: r.id,
      feedUrl: null,   // need to resolve via iTunes lookup
      genres: r.genres?.map(g => g.name) ?? [],
    }));
  } catch {
    return [];
  }
}

export async function resolveITunesFeedUrl(itunesId) {
  const url = `https://itunes.apple.com/lookup?id=${itunesId}&entity=podcast`;
  const res = await fetch(url);
  const json = await res.json();
  return json.results?.[0]?.feedUrl ?? null;
}
