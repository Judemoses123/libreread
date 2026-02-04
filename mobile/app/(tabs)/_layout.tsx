import { Tabs } from 'expo-router';
import React from 'react';
import { Platform, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { HapticTab } from '@/components/HapticTab';

export default function TabLayout() {
  const insets = useSafeAreaInsets();

  // On Android, we don't use absolute positioning so it pushes the content up naturally.
  // On iOS, we use absolute for the BlurView effect.
  const isAndroid = Platform.OS === 'android';

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: '#6C63FF',
        tabBarInactiveTintColor: '#666',
        headerShown: false,
        tabBarButton: HapticTab,
        tabBarShowLabel: true,
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          marginBottom: isAndroid ? 10 : 0, // Padding for Android text
        },
        tabBarStyle: {
          // KEY FIX: Only absolute on iOS. Android stays in the flex flow to avoid overlap.
          position: isAndroid ? 'relative' : 'absolute', 
          borderTopWidth: 0,
          backgroundColor: isAndroid ? '#050505' : 'transparent', 
          elevation: 8, // Adds a slight shadow on Android
          
          // Let the bar height adjust based on safe area
          height: isAndroid 
            ? 70 + (insets.bottom > 0 ? insets.bottom : 0) 
            : 64 + insets.bottom,
            
          paddingBottom: insets.bottom > 0 ? insets.bottom : (isAndroid ? 10 : 0),
          paddingTop: 10,
        },
        tabBarBackground: () =>
          Platform.OS === 'ios' ? (
            <BlurView
              intensity={80}
              tint="dark"
              style={StyleSheet.absoluteFill}
            />
          ) : null,
      }}>

      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? "grid" : "grid-outline"} size={22} color={color} />
          ),
        }}
      />

      <Tabs.Screen
        name="explore"
        options={{
          title: 'Explore',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? "compass" : "compass-outline"} size={24} color={color} />
          ),
        }}
      />

      <Tabs.Screen
        name="saved"
        options={{
          title: 'Library',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? "book" : "book-outline"} size={22} color={color} />
          ),
        }}
      />

      <Tabs.Screen
        name="community"
        options={{
          title: 'Social',
          tabBarIcon: ({ color, focused }) => (
            <MaterialCommunityIcons
              name={focused ? "account-group" : "account-group-outline"}
              size={24}
              color={color}
            />
          ),
        }}
      />
    </Tabs>
  );
}