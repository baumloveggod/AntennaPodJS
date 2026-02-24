import React, { useState } from 'react';
import { View, StyleSheet, Modal, TouchableOpacity } from 'react-native';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';

import { Colors } from '../theme';
import MiniPlayer from '../components/player/MiniPlayer';
import { DrawerContext } from './DrawerContext';
import { navigationRef } from './navigationRef';

// Screens
import HomeScreen from '../screens/home/HomeScreen';
import SubscriptionsScreen from '../screens/subscriptions/SubscriptionsScreen';
import QueueScreen from '../screens/queue/QueueScreen';
import EpisodesScreen from '../screens/episodes/EpisodesScreen';
import PlayerScreen from '../screens/player/PlayerScreen';
import FeedDetailScreen from '../screens/feed/FeedDetailScreen';
import EpisodeDetailScreen from '../screens/feed/EpisodeDetailScreen';
import DiscoveryScreen from '../screens/discovery/DiscoveryScreen';
import AddFeedScreen from '../screens/discovery/AddFeedScreen';
import SettingsScreen from '../screens/settings/SettingsScreen';
import HistoryScreen from '../screens/episodes/HistoryScreen';
import DownloadsScreen from '../screens/episodes/DownloadsScreen';
import DrawerContent from './CustomDrawer';
import AccountManagerScreen from '../screens/account/AccountManagerScreen';
import QRScannerScreen from '../screens/account/QRScannerScreen';

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

const NAV_THEME = {
  ...DefaultTheme,
  dark: true,
  colors: {
    ...DefaultTheme.colors,
    primary: Colors.primary,
    background: Colors.background,
    card: Colors.surface,
    text: Colors.text,
    border: Colors.border,
    notification: Colors.primary,
  },
};

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: {
          backgroundColor: Colors.surface,
          borderTopColor: Colors.border,
          borderTopWidth: 1,
          height: 60,
          paddingBottom: 8,
        },
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.textSecondary,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        tabBarIcon: ({ color, size, focused }) => {
          const icons = {
            Home: focused ? 'home' : 'home-outline',
            Subscriptions: focused ? 'albums' : 'albums-outline',
            Queue: focused ? 'list' : 'list-outline',
            Episodes: focused ? 'grid' : 'grid-outline',
          };
          return <Ionicons name={icons[route.name] ?? 'ellipse'} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} options={{ tabBarLabel: 'Home' }} />
      <Tab.Screen name="Subscriptions" component={SubscriptionsScreen} options={{ tabBarLabel: 'Podcasts' }} />
      <Tab.Screen name="Queue" component={QueueScreen} options={{ tabBarLabel: 'Warteschlange' }} />
      <Tab.Screen name="Episodes" component={EpisodesScreen} options={{ tabBarLabel: 'Episoden' }} />
    </Tab.Navigator>
  );
}

function MainStack() {
  return (
    <View style={styles.container}>
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: Colors.surface },
          headerTintColor: Colors.text,
          headerTitleStyle: { fontWeight: '700', color: Colors.text },
          cardStyle: { backgroundColor: Colors.background },
        }}
      >
        <Stack.Screen name="MainTabs" component={MainTabs} options={{ headerShown: false }} />
        <Stack.Screen name="FeedDetail" component={FeedDetailScreen} options={{ title: '' }} />
        <Stack.Screen name="EpisodeDetail" component={EpisodeDetailScreen} options={{ title: '' }} />
        <Stack.Screen name="Player" component={PlayerScreen} options={{ headerShown: false, presentation: 'modal' }} />
        <Stack.Screen name="Discovery" component={DiscoveryScreen} options={{ title: 'Podcasts entdecken' }} />
        <Stack.Screen name="AddFeed" component={AddFeedScreen} options={{ title: 'Feed hinzufügen' }} />
        <Stack.Screen name="History" component={HistoryScreen} options={{ title: 'Verlauf' }} />
        <Stack.Screen name="Downloads" component={DownloadsScreen} options={{ title: 'Downloads' }} />
        <Stack.Screen name="Settings" component={SettingsScreen} options={{ title: 'Einstellungen' }} />
        <Stack.Screen name="AccountManager" component={AccountManagerScreen} options={{ title: 'Revolution-Konto' }} />
        <Stack.Screen name="QRScanner" component={QRScannerScreen} options={{ headerShown: false, presentation: 'modal' }} />
      </Stack.Navigator>
      <MiniPlayer />
    </View>
  );
}

export default function AppNavigator() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const drawerCtx = {
    open: () => setDrawerOpen(true),
    close: () => setDrawerOpen(false),
  };

  return (
    <DrawerContext.Provider value={drawerCtx}>
      <NavigationContainer theme={NAV_THEME} ref={navigationRef}>
        <MainStack />

        {/* Nativer Modal-Drawer ohne Reanimated */}
        <Modal
          visible={drawerOpen}
          transparent
          animationType="slide"
          onRequestClose={() => setDrawerOpen(false)}
        >
          <View style={styles.drawerOverlay}>
            <TouchableOpacity
              style={styles.drawerBackdrop}
              activeOpacity={1}
              onPress={() => setDrawerOpen(false)}
            />
            <View style={styles.drawerPanel}>
              <DrawerContent onClose={() => setDrawerOpen(false)} />
            </View>
          </View>
        </Modal>
      </NavigationContainer>
    </DrawerContext.Provider>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  drawerOverlay: { flex: 1, flexDirection: 'row' },
  drawerBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' },
  drawerPanel: { width: 280, backgroundColor: Colors.surface },
});
