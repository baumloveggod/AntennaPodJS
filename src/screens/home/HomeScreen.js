import React, { useEffect, useCallback, useContext } from 'react';
import {
  View, Text, FlatList, StyleSheet, TouchableOpacity,
  Image, RefreshControl, ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFeedStore, useQueueStore, useInboxStore, usePlayerStore } from '../../store';
import { refreshAllFeeds } from '../../services/feedUpdater';
import { Colors, Spacing, Typography, Radii } from '../../theme';
import { formatDuration } from '../../services/rssParser';
import EpisodeRow from '../../components/episode/EpisodeRow';
import { DrawerContext } from '../../navigation/DrawerContext';

export default function HomeScreen({ navigation }) {
  const drawer = useContext(DrawerContext);
  const insets = useSafeAreaInsets();
  const feeds = useFeedStore(s => s.feeds);
  const queue = useQueueStore(s => s.queue);
  const inbox = useInboxStore(s => s.inbox);
  const loading = useFeedStore(s => s.loading);
  const loadFeeds = useFeedStore(s => s.loadFeeds);
  const loadQueue = useQueueStore(s => s.loadQueue);
  const loadInbox = useInboxStore(s => s.loadInbox);
  const setCurrentItem = usePlayerStore(s => s.setCurrentItem);

  useEffect(() => {
    loadFeeds();
    loadQueue();
    loadInbox();
  }, []);

  const onRefresh = useCallback(async () => {
    await refreshAllFeeds();
  }, []);

  const playItem = (item) => {
    setCurrentItem(item);
    navigation.navigate('Player');
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Toolbar */}
      <View style={styles.toolbar}>
        <TouchableOpacity onPress={() => drawer.open()} style={styles.menuBtn}>
          <Ionicons name="menu" size={26} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.toolbarTitle}>AntennaPod</Text>
        <TouchableOpacity onPress={() => navigation.navigate('Discovery')} style={styles.menuBtn}>
          <Ionicons name="search" size={24} color={Colors.text} />
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={onRefresh} tintColor={Colors.primary} />}
      >
        {/* Queue Section */}
        {queue.length > 0 && (
          <View style={styles.section}>
            <SectionHeader
              icon="list"
              title="Warteschlange"
              count={queue.length}
              onPress={() => navigation.navigate('Queue')}
            />
            {queue.slice(0, 3).map(item => (
              <EpisodeRow
                key={item.id}
                item={item}
                onPress={() => playItem(item)}
                onLongPress={() => navigation.navigate('EpisodeDetail', { item })}
                showFeedName
              />
            ))}
          </View>
        )}

        {/* Inbox Section */}
        {inbox.length > 0 && (
          <View style={styles.section}>
            <SectionHeader
              icon="mail"
              title="Inbox"
              count={inbox.length}
              onPress={() => {}}
            />
            {inbox.slice(0, 5).map(item => (
              <EpisodeRow
                key={item.id}
                item={item}
                onPress={() => playItem(item)}
                onLongPress={() => navigation.navigate('EpisodeDetail', { item })}
                showFeedName
              />
            ))}
          </View>
        )}

        {/* Subscriptions Overview */}
        {feeds.length > 0 && (
          <View style={styles.section}>
            <SectionHeader
              icon="albums"
              title="Abonnements"
              count={feeds.length}
              onPress={() => navigation.navigate('Subscriptions')}
            />
            <FlatList
              data={feeds.slice(0, 10)}
              keyExtractor={f => String(f.id)}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.feedRow}
              renderItem={({ item: feed }) => (
                <TouchableOpacity
                  style={styles.feedChip}
                  onPress={() => navigation.navigate('FeedDetail', { feedId: feed.id })}
                  activeOpacity={0.75}
                >
                  <Image
                    source={feed.imageUrl ? { uri: feed.imageUrl } : require('../../../assets/placeholder.png')}
                    style={styles.feedChipImage}
                  />
                  <Text style={styles.feedChipTitle} numberOfLines={2}>{feed.title}</Text>
                </TouchableOpacity>
              )}
            />
          </View>
        )}

        {/* Empty state */}
        {feeds.length === 0 && !loading && (
          <View style={styles.emptyState}>
            <Ionicons name="radio-outline" size={80} color={Colors.textMuted} />
            <Text style={styles.emptyTitle}>Noch keine Podcasts</Text>
            <Text style={styles.emptySubtitle}>Entdecke und abonniere Podcasts!</Text>
            <TouchableOpacity
              style={styles.addButton}
              onPress={() => navigation.navigate('Discovery')}
            >
              <Ionicons name="add" size={20} color={Colors.text} style={{ marginRight: 6 }} />
              <Text style={styles.addButtonText}>Podcast hinzufügen</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={{ height: 100 }} />
      </ScrollView>
    </View>
  );
}

function SectionHeader({ icon, title, count, onPress }) {
  return (
    <TouchableOpacity style={styles.sectionHeader} onPress={onPress} activeOpacity={0.7}>
      <Ionicons name={icon} size={18} color={Colors.primary} style={{ marginRight: 8 }} />
      <Text style={styles.sectionTitle}>{title}</Text>
      {count > 0 && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{count}</Text>
        </View>
      )}
      <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} style={{ marginLeft: 'auto' }} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  toolbar: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: Spacing.md, paddingVertical: 12,
    backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  menuBtn: { padding: 4, marginRight: 4 },
  toolbarTitle: { ...Typography.heading2, color: Colors.text, flex: 1, marginLeft: Spacing.sm },
  section: { marginTop: Spacing.md },
  sectionHeader: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm,
    marginBottom: 4,
  },
  sectionTitle: { ...Typography.heading3, color: Colors.text },
  badge: {
    backgroundColor: Colors.primary, borderRadius: Radii.full,
    minWidth: 20, height: 20, justifyContent: 'center', alignItems: 'center',
    paddingHorizontal: 5, marginLeft: 8,
  },
  badgeText: { color: Colors.text, fontSize: 11, fontWeight: '700' },
  feedRow: { paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm },
  feedChip: { width: 90, marginRight: Spacing.md, alignItems: 'center' },
  feedChipImage: { width: 72, height: 72, borderRadius: Radii.md, backgroundColor: Colors.surfaceVariant },
  feedChipTitle: { ...Typography.caption, color: Colors.textSecondary, textAlign: 'center', marginTop: 6 },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 80, paddingHorizontal: 40 },
  emptyTitle: { ...Typography.heading2, color: Colors.text, marginTop: 24, textAlign: 'center' },
  emptySubtitle: { ...Typography.body, color: Colors.textSecondary, marginTop: 8, textAlign: 'center' },
  addButton: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: Colors.primary, borderRadius: Radii.full,
    paddingVertical: 12, paddingHorizontal: 24, marginTop: 32,
  },
  addButtonText: { ...Typography.body, color: Colors.text, fontWeight: '700' },
});
