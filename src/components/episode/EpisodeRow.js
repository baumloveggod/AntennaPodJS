import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Typography, Radii } from '../../theme';
import { formatDuration } from '../../services/rssParser';
import { usePlayerStore, useQueueStore } from '../../store';

export default function EpisodeRow({ item, onPress, onLongPress, showFeedName = false }) {
  const addToQueue = useQueueStore(s => s.addToQueue);
  const removeFromQueue = useQueueStore(s => s.removeFromQueue);
  const currentItem = usePlayerStore(s => s.currentItem);
  const isPlaying = usePlayerStore(s => s.isPlaying);
  const isCurrentItem = currentItem?.id === item.id;

  const imageUrl = item.imageUrl ?? item.feedImageUrl;
  const isPlayed = item.playState === 1;
  const isDownloaded = item.media?.isDownloaded;

  return (
    <TouchableOpacity
      style={[styles.row, isCurrentItem && styles.rowActive]}
      onPress={onPress}
      onLongPress={onLongPress}
      activeOpacity={0.7}
    >
      <View style={styles.imageContainer}>
        <Image
          source={imageUrl ? { uri: imageUrl } : require('../../../assets/placeholder.png')}
          style={styles.image}
        />
        {isCurrentItem && isPlaying && (
          <View style={styles.playingOverlay}>
            <Ionicons name="musical-notes" size={16} color={Colors.primary} />
          </View>
        )}
      </View>

      <View style={styles.content}>
        {showFeedName && item.feedTitle && (
          <Text style={styles.feedName} numberOfLines={1}>{item.feedTitle}</Text>
        )}
        <Text style={[styles.title, isPlayed && styles.titlePlayed]} numberOfLines={2}>
          {item.title}
        </Text>
        <View style={styles.meta}>
          {item.media?.duration > 0 && (
            <Text style={styles.metaText}>{formatDuration(item.media.duration)}</Text>
          )}
          {item.pubDate && (
            <Text style={styles.metaText}>
              {new Date(item.pubDate).toLocaleDateString('de-DE', { day: '2-digit', month: 'short' })}
            </Text>
          )}
          {isDownloaded && (
            <Ionicons name="checkmark-circle" size={13} color={Colors.success} style={{ marginLeft: 4 }} />
          )}
        </View>
      </View>

      <View style={styles.actions}>
        <TouchableOpacity
          style={styles.actionBtn}
          onPress={() => item.isQueued ? removeFromQueue(item.id) : addToQueue(item)}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons
            name={item.isQueued ? 'remove-circle-outline' : 'add-circle-outline'}
            size={22}
            color={item.isQueued ? Colors.primary : Colors.textSecondary}
          />
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Ionicons name="ellipsis-vertical" size={20} color={Colors.textSecondary} />
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: Colors.border,
  },
  rowActive: { backgroundColor: `${Colors.primary}10` },
  imageContainer: { position: 'relative', marginRight: Spacing.md },
  image: { width: 56, height: 56, borderRadius: Radii.sm, backgroundColor: Colors.surfaceVariant },
  playingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.45)',
    borderRadius: Radii.sm,
    justifyContent: 'center', alignItems: 'center',
  },
  content: { flex: 1 },
  feedName: { ...Typography.caption, color: Colors.primary, marginBottom: 2 },
  title: { ...Typography.body, color: Colors.text, lineHeight: 20 },
  titlePlayed: { color: Colors.textMuted },
  meta: { flexDirection: 'row', alignItems: 'center', marginTop: 4, gap: 8 },
  metaText: { ...Typography.caption, color: Colors.textSecondary },
  actions: { flexDirection: 'row', alignItems: 'center', marginLeft: 4 },
  actionBtn: { padding: 4 },
});
