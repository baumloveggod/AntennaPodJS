// ─────────────────────────────────────────────
//  RSS / Atom Feed Parser
// ─────────────────────────────────────────────

const DURATION_RE = /^(?:(\d+):)?(\d+):(\d+)$/;

function parseDuration(str) {
  if (!str) return 0;
  const m = DURATION_RE.exec(str.trim());
  if (m) {
    const h = parseInt(m[1] || 0);
    const min = parseInt(m[2]);
    const sec = parseInt(m[3]);
    return (h * 3600 + min * 60 + sec) * 1000;
  }
  const secs = parseInt(str);
  return isNaN(secs) ? 0 : secs * 1000;
}

function parseDate(str) {
  if (!str) return null;
  const d = new Date(str);
  return isNaN(d.getTime()) ? null : d.getTime();
}

function getText(doc, tagName, ns = '') {
  const tag = ns ? `${ns}:${tagName}` : tagName;
  // crude XML text extraction without DOM
  const re = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i');
  const m = re.exec(doc);
  if (!m) return null;
  return m[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').trim();
}

function getAttr(tag, attr) {
  const re = new RegExp(`${attr}=["']([^"']*)["']`, 'i');
  const m = re.exec(tag);
  return m ? m[1] : null;
}

export async function fetchAndParseFeed(url) {
  const response = await fetch(url, {
    headers: { 'User-Agent': 'AntennaPodJS/1.0' },
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }
  const xml = await response.text();
  return parseFeedXml(xml, url);
}

export function parseFeedXml(xml, feedUrl = '') {
  const isAtom = /<feed[^>]+xmlns.*atom/i.test(xml);
  if (isAtom) return parseAtomFeed(xml, feedUrl);
  return parseRssFeed(xml, feedUrl);
}

// ─── RSS 2.0 ──────────────────────────────────────────────────────────────────

function parseRssFeed(xml, feedUrl) {
  const channelMatch = xml.match(/<channel[^>]*>([\s\S]*?)<\/channel>/i);
  const channelXml = channelMatch ? channelMatch[1] : xml;

  const imageUrlInTag = (() => {
    const imgBlock = channelXml.match(/<image[^>]*>([\s\S]*?)<\/image>/i);
    if (imgBlock) {
      const urlM = imgBlock[1].match(/<url[^>]*>([^<]*)<\/url>/i);
      return urlM ? urlM[1].trim() : null;
    }
    return null;
  })();

  const itunesImage = (() => {
    const m = channelXml.match(/<itunes:image[^>]+href=["']([^"']*)["']/i);
    return m ? m[1] : null;
  })();

  const feed = {
    url: feedUrl,
    title: getText(channelXml, 'title') ?? '',
    description: getText(channelXml, 'description') ?? '',
    imageUrl: itunesImage ?? imageUrlInTag,
    author: getText(channelXml, 'author', 'itunes') ?? getText(channelXml, 'managingEditor') ?? '',
    language: getText(channelXml, 'language') ?? '',
    link: getText(channelXml, 'link') ?? '',
    lastUpdate: parseDate(getText(channelXml, 'lastBuildDate') ?? getText(channelXml, 'pubDate')),
    type: 'RSS',
    tags: [],
    items: [],
  };

  const itemMatches = [...channelXml.matchAll(/<item[^>]*>([\s\S]*?)<\/item>/gi)];
  feed.items = itemMatches.map(m => parseRssItem(m[1], feed));

  return feed;
}

function parseRssItem(xml, feed) {
  const enclosureMatch = xml.match(/<enclosure([^>]*)\/>/i) || xml.match(/<enclosure([^>]*)><\/enclosure>/i);
  let media = null;
  if (enclosureMatch) {
    const encTag = enclosureMatch[1];
    const url = getAttr(encTag, 'url');
    const type = getAttr(encTag, 'type') ?? 'audio/mpeg';
    const length = parseInt(getAttr(encTag, 'length') ?? '0');
    if (url) {
      media = {
        downloadUrl: url,
        mimeType: type,
        size: length,
        duration: parseDuration(getText(xml, 'duration', 'itunes') ?? ''),
      };
    }
  }

  const itunesImage = (() => {
    const m = xml.match(/<itunes:image[^>]+href=["']([^"']*)["']/i);
    return m ? m[1] : null;
  })();

  return {
    title: getText(xml, 'title') ?? '',
    description: stripHtml(getText(xml, 'description') ?? getText(xml, 'summary', 'itunes') ?? ''),
    pubDate: parseDate(getText(xml, 'pubDate')),
    link: getText(xml, 'link') ?? getText(xml, 'guid') ?? '',
    imageUrl: itunesImage ?? feed.imageUrl,
    podcastIndexChapterUrl: (() => {
      const m = xml.match(/<podcast:chapters[^>]+url=["']([^"']*)["']/i);
      return m ? m[1] : null;
    })(),
    media,
  };
}

// ─── Atom ─────────────────────────────────────────────────────────────────────

function parseAtomFeed(xml, feedUrl) {
  const titleM = xml.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const authorM = xml.match(/<author[^>]*>([\s\S]*?)<\/author>/i);
  const authorName = authorM ? getText(authorM[1], 'name') ?? '' : '';
  const linkM = xml.match(/<link[^>]+rel=["']alternate["'][^>]+href=["']([^"']*)["']/i)
              || xml.match(/<link[^>]+href=["']([^"']*)["'][^>]+rel=["']alternate["']/i)
              || xml.match(/<link[^>]+href=["']([^"']*)["']/i);

  const feed = {
    url: feedUrl,
    title: titleM ? titleM[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').trim() : '',
    description: getText(xml, 'subtitle') ?? '',
    imageUrl: (() => { const m = xml.match(/<logo[^>]*>([\s\S]*?)<\/logo>/i); return m ? m[1].trim() : null; })(),
    author: authorName,
    language: '',
    link: linkM ? linkM[1] : feedUrl,
    lastUpdate: parseDate(getText(xml, 'updated')),
    type: 'ATOM',
    tags: [],
    items: [],
  };

  const entryMatches = [...xml.matchAll(/<entry[^>]*>([\s\S]*?)<\/entry>/gi)];
  feed.items = entryMatches.map(m => parseAtomEntry(m[1], feed));
  return feed;
}

function parseAtomEntry(xml, feed) {
  const linkM = xml.match(/<link[^>]+rel=["']enclosure["'][^>]+href=["']([^"']*)["'][^>]+type=["']([^"']*)["'][^>]*(?:length=["']([^"']*)["'])?/i)
              || xml.match(/<link[^>]+href=["']([^"']*)["'][^>]+type=["'](audio|video)[^"']*["']/i);

  let media = null;
  if (linkM) {
    media = {
      downloadUrl: linkM[1],
      mimeType: linkM[2] ?? 'audio/mpeg',
      size: parseInt(linkM[3] ?? '0'),
      duration: 0,
    };
  }

  return {
    title: getText(xml, 'title') ?? '',
    description: stripHtml(getText(xml, 'content') ?? getText(xml, 'summary') ?? ''),
    pubDate: parseDate(getText(xml, 'published') ?? getText(xml, 'updated')),
    link: (() => {
      const m = xml.match(/<link[^>]+rel=["']alternate["'][^>]+href=["']([^"']*)["']/i)
              || xml.match(/<link[^>]+href=["']([^"']*)["']/i);
      return m ? m[1] : '';
    })(),
    imageUrl: feed.imageUrl,
    podcastIndexChapterUrl: null,
    media,
  };
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

export function stripHtml(html) {
  return html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s{3,}/g, '\n\n')
    .trim();
}

export function formatDuration(ms) {
  if (!ms) return '0:00';
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const min = Math.floor((totalSec % 3600) / 60);
  const sec = totalSec % 60;
  if (h > 0) return `${h}:${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  return `${min}:${String(sec).padStart(2, '0')}`;
}

export function formatBytes(bytes) {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
