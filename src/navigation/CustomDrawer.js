import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Typography } from '../theme';
import { navigateToTab, navigate } from './navigationRef';

const DRAWER_ITEMS = [
  { label: 'Home', icon: 'home-outline', screen: 'MainTabs', tab: 'Home' },
  { label: 'Abonnements', icon: 'albums-outline', screen: 'MainTabs', tab: 'Subscriptions' },
  { label: 'Warteschlange', icon: 'list-outline', screen: 'MainTabs', tab: 'Queue' },
  { label: 'Alle Episoden', icon: 'grid-outline', screen: 'MainTabs', tab: 'Episodes' },
  null,
  { label: 'Downloads', icon: 'download-outline', screen: 'Downloads' },
  { label: 'Verlauf', icon: 'time-outline', screen: 'History' },
  null,
  { label: 'Podcast entdecken', icon: 'search-outline', screen: 'Discovery' },
  { label: 'Einstellungen', icon: 'settings-outline', screen: 'Settings' },
  null,
  { label: 'Revolution-Konto', icon: 'shield-checkmark-outline', screen: 'AccountManager' },
];

export default function CustomDrawer({ onClose }) {
  const handleNavigate = (item) => {
    onClose();
    if (item.tab) {
      navigateToTab(item.tab);
    } else {
      navigate(item.screen);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.logoContainer}>
          <Ionicons name="radio" size={32} color={Colors.primary} />
        </View>
        <Text style={styles.appName}>AntennaPod</Text>
        <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
          <Ionicons name="close" size={24} color={Colors.textSecondary} />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {DRAWER_ITEMS.map((item, i) => {
          if (item === null) return <View key={`div-${i}`} style={styles.divider} />;
          return (
            <TouchableOpacity
              key={item.label}
              style={styles.item}
              onPress={() => handleNavigate(item)}
              activeOpacity={0.7}
            >
              <Ionicons name={item.icon} size={22} color={Colors.textSecondary} style={styles.itemIcon} />
              <Text style={styles.itemLabel}>{item.label}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.surface },
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: Spacing.md, paddingTop: 56, paddingBottom: Spacing.lg,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  logoContainer: {
    width: 44, height: 44, borderRadius: 10,
    backgroundColor: Colors.surfaceVariant,
    justifyContent: 'center', alignItems: 'center',
    marginRight: Spacing.md,
  },
  appName: { ...Typography.heading2, color: Colors.text, flex: 1 },
  closeBtn: { padding: 4 },
  item: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: Spacing.md, paddingVertical: 14,
  },
  itemIcon: { marginRight: Spacing.md, width: 24 },
  itemLabel: { ...Typography.body, color: Colors.text },
  divider: {
    height: 1, backgroundColor: Colors.border,
    marginVertical: Spacing.sm, marginHorizontal: Spacing.md,
  },
});
