import React, { useState, useEffect } from 'react';
import {
  View, Text, FlatList, TextInput, TouchableOpacity,
  Image, StyleSheet, ActivityIndicator, Keyboard,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { searchITunes, getITunesTopCharts, resolveITunesFeedUrl } from '../../services/podcastDiscovery';
import { subscribeFeed } from '../../services/feedUpdater';
import { Colors, Spacing, Typography, Radii } from '../../theme';

export default function DiscoveryScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [topCharts, setTopCharts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [subscribing, setSubscribing] = useState(null);

  useEffect(() => {
    getITunesTopCharts(20).then(setTopCharts).catch(() => {});
  }, []);

  const search = async () => {
    if (!query.trim()) return;
    Keyboard.dismiss();
    setLoading(true);
    try {
      const res = await searchITunes(query.trim());
      setResults(res);
    } catch (e) {
      console.warn('[Discovery] search error', e.message);
    } finally {
      setLoading(false);
    }
  };

  const subscribe = async (podcast) => {
    let feedUrl = podcast.feedUrl;
    if (!feedUrl && podcast.itunesId) {
      feedUrl = await resolveITunesFeedUrl(podcast.itunesId);
    }
    if (!feedUrl) {
      alert('Feed-URL nicht gefunden');
      return;
    }
    setSubscribing(podcast.itunesId ?? feedUrl);
    try {
      await subscribeFeed(feedUrl);
      navigation.navigate('Subscriptions');
    } catch (e) {
      alert(`Fehler beim Abonnieren: ${e.message}`);
    } finally {
      setSubscribing(null);
    }
  };

  const displayList = results.length > 0 ? results : topCharts;
  const isTopCharts = results.length === 0;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Search bar */}
      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <Ionicons name="search" size={18} color={Colors.textSecondary} style={{ marginRight: 8 }} />
          <TextInput
            style={styles.searchInput}
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={search}
            placeholder="Podcast suchen..."
            placeholderTextColor={Colors.textMuted}
            returnKeyType="search"
            autoFocus
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => { setQuery(''); setResults([]); }}>
              <Ionicons name="close-circle" size={18} color={Colors.textSecondary} />
            </TouchableOpacity>
          )}
        </View>
        <TouchableOpacity style={styles.urlBtn} onPress={() => navigation.navigate('AddFeed')}>
          <Ionicons name="link" size={22} color={Colors.primary} />
        </TouchableOpacity>
      </View>

      {loading && <ActivityIndicator color={Colors.primary} style={{ padding: 20 }} />}

      <FlatList
        data={displayList}
        keyExtractor={(item, i) => `${item.itunesId ?? item.feedUrl ?? i}`}
        contentContainerStyle={{ paddingBottom: 100 }}
        ListHeaderComponent={
          <Text style={styles.sectionLabel}>
            {isTopCharts ? 'Top-Charts' : `${results.length} Ergebnisse`}
          </Text>
        }
        renderItem={({ item: podcast }) => {
          const key = podcast.itunesId ?? podcast.feedUrl;
          const isSubscribing = subscribing === key;
          return (
            <View style={styles.podcastRow}>
              <Image
                source={podcast.imageUrl ? { uri: podcast.imageUrl } : require('../../../assets/placeholder.png')}
                style={styles.podcastImage}
              />
              <View style={styles.podcastInfo}>
                <Text style={styles.podcastTitle} numberOfLines={1}>{podcast.title}</Text>
                <Text style={styles.podcastAuthor} numberOfLines={1}>{podcast.author}</Text>
                {podcast.genres?.length > 0 && (
                  <Text style={styles.podcastGenre} numberOfLines={1}>
                    {podcast.genres.slice(0, 2).join(', ')}
                  </Text>
                )}
              </View>
              <TouchableOpacity
                style={styles.subscribeBtn}
                onPress={() => subscribe(podcast)}
                disabled={isSubscribing}
              >
                {isSubscribing ? (
                  <ActivityIndicator size="small" color={Colors.text} />
                ) : (
                  <Ionicons name="add" size={20} color={Colors.text} />
                )}
              </TouchableOpacity>
            </View>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  searchRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm,
    backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.border,
    gap: Spacing.sm,
  },
  searchBox: {
    flex: 1, flexDirection: 'row', alignItems: 'center',
    backgroundColor: Colors.surfaceVariant, borderRadius: Radii.full,
    paddingHorizontal: Spacing.md, height: 42,
  },
  searchInput: { flex: 1, color: Colors.text, fontSize: 16 },
  urlBtn: { padding: Spacing.sm },
  sectionLabel: { ...Typography.label, color: Colors.textSecondary, padding: Spacing.md },
  podcastRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: Colors.border,
  },
  podcastImage: {
    width: 60, height: 60, borderRadius: Radii.md,
    backgroundColor: Colors.surfaceVariant, marginRight: Spacing.md,
  },
  podcastInfo: { flex: 1 },
  podcastTitle: { ...Typography.body, color: Colors.text, fontWeight: '600' },
  podcastAuthor: { ...Typography.bodySmall, color: Colors.textSecondary, marginTop: 2 },
  podcastGenre: { ...Typography.caption, color: Colors.textMuted, marginTop: 2 },
  subscribeBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: Colors.primary,
    justifyContent: 'center', alignItems: 'center',
  },
});
