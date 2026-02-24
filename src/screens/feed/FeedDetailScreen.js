import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, FlatList, Image, TouchableOpacity,
  StyleSheet, Alert, ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as DB from '../../db/database';
import { useFeedStore, usePlayerStore } from '../../store';
import { refreshFeed } from '../../services/feedUpdater';
import { Colors, Spacing, Typography, Radii } from '../../theme';
import EpisodeRow from '../../components/episode/EpisodeRow';

export default function FeedDetailScreen({ route, navigation }) {
  const insets = useSafeAreaInsets();
  const { feedId } = route.params;
  const feeds = useFeedStore(s => s.feeds);
  const removeFeed = useFeedStore(s => s.removeFeed);
  const setCurrentItem = usePlayerStore(s => s.setCurrentItem);
  const feed = feeds.find(f => f.id === feedId);

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (!feed) return;
    navigation.setOptions({ title: feed.title });
    DB.getFeedItems(feedId).then(data => {
      setItems(data);
      setLoading(false);
    });
  }, [feedId]);

  const onRefresh = useCallback(async () => {
    if (!feed) return;
    setRefreshing(true);
    await refreshFeed(feed);
    const data = await DB.getFeedItems(feedId);
    setItems(data);
    setRefreshing(false);
  }, [feed]);

  const unsubscribe = () => {
    Alert.alert(
      'Abonnement beenden',
      `"${feed?.title}" wirklich abbestellen?`,
      [
        { text: 'Abbrechen', style: 'cancel' },
        { text: 'Abbestellen', style: 'destructive', onPress: async () => {
          await removeFeed(feedId);
          navigation.goBack();
        }},
      ]
    );
  };

  if (!feed) return <View style={styles.container} />;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <FlatList
        data={items}
        keyExtractor={item => String(item.id)}
        contentContainerStyle={{ paddingBottom: 100 }}
        refreshing={refreshing}
        onRefresh={onRefresh}
        ListHeaderComponent={
          <View>
            {/* Feed Header */}
            <View style={styles.header}>
              <Image
                source={feed.imageUrl ? { uri: feed.imageUrl } : require('../../../assets/placeholder.png')}
                style={styles.coverImage}
              />
              <View style={styles.headerInfo}>
                <Text style={styles.feedTitle}>{feed.title}</Text>
                {feed.author ? <Text style={styles.feedAuthor}>{feed.author}</Text> : null}
                {feed.description ? (
                  <Text style={styles.feedDesc} numberOfLines={3}>{feed.description}</Text>
                ) : null}
                <View style={styles.headerActions}>
                  <TouchableOpacity style={styles.actionChip} onPress={onRefresh}>
                    <Ionicons name="refresh" size={16} color={Colors.primary} />
                    <Text style={styles.actionChipText}>Aktualisieren</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.actionChip} onPress={unsubscribe}>
                    <Ionicons name="trash-outline" size={16} color={Colors.error} />
                    <Text style={[styles.actionChipText, { color: Colors.error }]}>Abbestellen</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            {/* Episode Count */}
            <View style={styles.episodeHeader}>
              <Text style={styles.episodeCount}>{items.length} Episoden</Text>
            </View>

            {loading && <ActivityIndicator color={Colors.primary} style={{ padding: 20 }} />}
          </View>
        }
        renderItem={({ item }) => (
          <EpisodeRow
            item={item}
            onPress={() => { setCurrentItem(item); navigation.navigate('Player'); }}
            onLongPress={() => navigation.navigate('EpisodeDetail', { item })}
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row', padding: Spacing.md,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  coverImage: {
    width: 100, height: 100, borderRadius: Radii.md,
    backgroundColor: Colors.surfaceVariant, marginRight: Spacing.md,
  },
  headerInfo: { flex: 1 },
  feedTitle: { ...Typography.heading3, color: Colors.text, marginBottom: 4 },
  feedAuthor: { ...Typography.bodySmall, color: Colors.primary, marginBottom: 6 },
  feedDesc: { ...Typography.bodySmall, color: Colors.textSecondary, lineHeight: 18 },
  headerActions: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.sm },
  actionChip: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 10, paddingVertical: 5,
    backgroundColor: Colors.surfaceVariant, borderRadius: Radii.full,
  },
  actionChipText: { ...Typography.caption, color: Colors.primary, fontWeight: '600' },
  episodeHeader: { padding: Spacing.md, paddingBottom: Spacing.sm },
  episodeCount: { ...Typography.label, color: Colors.textSecondary },
});
