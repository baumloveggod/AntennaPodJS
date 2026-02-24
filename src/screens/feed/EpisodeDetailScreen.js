import React from 'react';
import {
  View, Text, Image, ScrollView, TouchableOpacity, StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Typography, Radii } from '../../theme';
import { formatDuration } from '../../services/rssParser';
import { usePlayerStore, useQueueStore } from '../../store';

export default function EpisodeDetailScreen({ route, navigation }) {
  const insets = useSafeAreaInsets();
  const { item } = route.params;
  const setCurrentItem = usePlayerStore(s => s.setCurrentItem);
  const addToQueue = useQueueStore(s => s.addToQueue);
  const removeFromQueue = useQueueStore(s => s.removeFromQueue);

  const play = () => {
    setCurrentItem(item);
    navigation.navigate('Player');
  };

  const imageUrl = item.imageUrl ?? item.feedImageUrl;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <ScrollView contentContainerStyle={{ paddingBottom: 100 }}>
        {/* Cover + Title */}
        <View style={styles.hero}>
          <Image
            source={imageUrl ? { uri: imageUrl } : require('../../../assets/placeholder.png')}
            style={styles.cover}
          />
          {item.feedTitle && (
            <Text style={styles.feedName}>{item.feedTitle}</Text>
          )}
          <Text style={styles.title}>{item.title}</Text>

          {/* Meta */}
          <View style={styles.meta}>
            {item.pubDate && (
              <Text style={styles.metaText}>
                {new Date(item.pubDate).toLocaleDateString('de-DE', {
                  day: '2-digit', month: 'long', year: 'numeric',
                })}
              </Text>
            )}
            {item.media?.duration > 0 && (
              <Text style={styles.metaText}>{formatDuration(item.media.duration)}</Text>
            )}
          </View>
        </View>

        {/* Actions */}
        <View style={styles.actions}>
          <TouchableOpacity style={styles.playBtn} onPress={play}>
            <Ionicons name="play" size={22} color={Colors.text} />
            <Text style={styles.playBtnText}>Abspielen</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.iconBtn}
            onPress={() => item.isQueued ? removeFromQueue(item.id) : addToQueue(item)}
          >
            <Ionicons
              name={item.isQueued ? 'remove-circle-outline' : 'add-circle-outline'}
              size={26}
              color={item.isQueued ? Colors.primary : Colors.textSecondary}
            />
          </TouchableOpacity>

          <TouchableOpacity style={styles.iconBtn}>
            <Ionicons
              name={item.media?.isDownloaded ? 'checkmark-circle' : 'download-outline'}
              size={26}
              color={item.media?.isDownloaded ? Colors.success : Colors.textSecondary}
            />
          </TouchableOpacity>

          <TouchableOpacity style={styles.iconBtn}>
            <Ionicons
              name={item.isFavorite ? 'star' : 'star-outline'}
              size={26}
              color={item.isFavorite ? Colors.warning : Colors.textSecondary}
            />
          </TouchableOpacity>
        </View>

        {/* Description */}
        {item.description ? (
          <View style={styles.descSection}>
            <Text style={styles.descLabel}>Beschreibung</Text>
            <Text style={styles.description}>{item.description}</Text>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  hero: { padding: Spacing.md, alignItems: 'center' },
  cover: {
    width: 200, height: 200, borderRadius: Radii.lg,
    backgroundColor: Colors.surfaceVariant, marginBottom: Spacing.md,
  },
  feedName: { ...Typography.bodySmall, color: Colors.primary, marginBottom: 6 },
  title: { ...Typography.heading2, color: Colors.text, textAlign: 'center', lineHeight: 28 },
  meta: { flexDirection: 'row', gap: 16, marginTop: 12 },
  metaText: { ...Typography.bodySmall, color: Colors.textSecondary },
  actions: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm,
    borderTopWidth: 1, borderBottomWidth: 1, borderColor: Colors.border,
    gap: Spacing.sm,
  },
  playBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: Colors.primary, borderRadius: Radii.full,
    paddingVertical: 12, gap: 8,
  },
  playBtnText: { ...Typography.body, color: Colors.text, fontWeight: '700' },
  iconBtn: { padding: Spacing.sm },
  descSection: { padding: Spacing.md },
  descLabel: { ...Typography.label, color: Colors.textSecondary, marginBottom: 10 },
  description: { ...Typography.body, color: Colors.textSecondary, lineHeight: 24 },
});
