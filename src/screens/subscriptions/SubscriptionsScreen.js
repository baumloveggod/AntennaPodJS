import React, { useEffect, useState, useCallback, useContext } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, Image,
  StyleSheet, TextInput, RefreshControl,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFeedStore } from '../../store';
import { refreshAllFeeds } from '../../services/feedUpdater';
import { Colors, Spacing, Typography, Radii } from '../../theme';
import { DrawerContext } from '../../navigation/DrawerContext';

const NUM_COLUMNS = 3;

export default function SubscriptionsScreen({ navigation }) {
  const drawer = useContext(DrawerContext);
  const insets = useSafeAreaInsets();
  const feeds = useFeedStore(s => s.feeds);
  const loading = useFeedStore(s => s.loading);
  const loadFeeds = useFeedStore(s => s.loadFeeds);
  const [query, setQuery] = useState('');
  const [searchVisible, setSearchVisible] = useState(false);

  useEffect(() => { loadFeeds(); }, []);

  const filtered = query
    ? feeds.filter(f => f.title.toLowerCase().includes(query.toLowerCase()))
    : feeds;

  const onRefresh = useCallback(async () => {
    await refreshAllFeeds();
    loadFeeds();
  }, []);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Toolbar */}
      <View style={styles.toolbar}>
        <TouchableOpacity onPress={() => drawer.open()} style={styles.menuBtn}>
          <Ionicons name="menu" size={26} color={Colors.text} />
        </TouchableOpacity>
        {searchVisible ? (
          <TextInput
            style={styles.searchInput}
            value={query}
            onChangeText={setQuery}
            placeholder="Suchen..."
            placeholderTextColor={Colors.textMuted}
            autoFocus
          />
        ) : (
          <Text style={styles.toolbarTitle}>Abonnements</Text>
        )}
        <TouchableOpacity onPress={() => { setSearchVisible(!searchVisible); setQuery(''); }} style={styles.menuBtn}>
          <Ionicons name={searchVisible ? 'close' : 'search'} size={24} color={Colors.text} />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => navigation.navigate('Discovery')} style={styles.menuBtn}>
          <Ionicons name="add" size={26} color={Colors.primary} />
        </TouchableOpacity>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={f => String(f.id)}
        numColumns={NUM_COLUMNS}
        contentContainerStyle={styles.grid}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={onRefresh} tintColor={Colors.primary} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="albums-outline" size={64} color={Colors.textMuted} />
            <Text style={styles.emptyText}>Keine Abonnements</Text>
            <TouchableOpacity style={styles.addBtn} onPress={() => navigation.navigate('Discovery')}>
              <Text style={styles.addBtnText}>Podcasts entdecken</Text>
            </TouchableOpacity>
          </View>
        }
        renderItem={({ item: feed }) => (
          <TouchableOpacity
            style={styles.feedCard}
            onPress={() => navigation.navigate('FeedDetail', { feedId: feed.id })}
            activeOpacity={0.75}
          >
            <Image
              source={feed.imageUrl ? { uri: feed.imageUrl } : require('../../../assets/placeholder.png')}
              style={styles.feedImage}
            />
            <Text style={styles.feedTitle} numberOfLines={2}>{feed.title}</Text>
            {feed.itemCount > 0 && (
              <Text style={styles.feedCount}>{feed.itemCount} Ep.</Text>
            )}
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const CARD_SIZE = (360 - Spacing.md * 2 - Spacing.sm * (NUM_COLUMNS - 1)) / NUM_COLUMNS;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  toolbar: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: Spacing.md, paddingVertical: 12,
    backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  menuBtn: { padding: 4, marginHorizontal: 2 },
  toolbarTitle: { ...Typography.heading2, color: Colors.text, flex: 1, marginLeft: Spacing.sm },
  searchInput: {
    flex: 1, height: 36, backgroundColor: Colors.surfaceVariant,
    borderRadius: Radii.full, paddingHorizontal: Spacing.md,
    color: Colors.text, marginHorizontal: Spacing.sm,
  },
  grid: { padding: Spacing.md, gap: Spacing.sm },
  feedCard: {
    flex: 1 / NUM_COLUMNS, margin: Spacing.xs / 2,
    alignItems: 'center', maxWidth: CARD_SIZE,
  },
  feedImage: {
    width: '100%', aspectRatio: 1,
    borderRadius: Radii.md, backgroundColor: Colors.surfaceVariant,
  },
  feedTitle: { ...Typography.caption, color: Colors.text, textAlign: 'center', marginTop: 6 },
  feedCount: { ...Typography.caption, color: Colors.textMuted, marginTop: 2 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 80 },
  emptyText: { ...Typography.body, color: Colors.textSecondary, marginTop: 16 },
  addBtn: {
    backgroundColor: Colors.primary, borderRadius: Radii.full,
    paddingVertical: 10, paddingHorizontal: 24, marginTop: 20,
  },
  addBtnText: { ...Typography.body, color: Colors.text, fontWeight: '700' },
});
