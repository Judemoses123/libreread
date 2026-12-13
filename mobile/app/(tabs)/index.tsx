import React, { useEffect, useState, useMemo, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  FlatList,
  View,
  ScrollView,
  Pressable,
  Image,
  ActivityIndicator,
  RefreshControl,
  Dimensions
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSelector } from 'react-redux';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api, gutendex } from '@/services/api';
import { StorageService } from '@/services/StorageService';
import Header from '@/components/Header';
import BookCard from '@/components/BookCard';

const HomeScreen = () => {
  const user = useSelector((state: any) => state.auth.user);
  const [reading, setReading] = useState<any>(null);
  const [library, setLibrary] = useState<any[]>([]);
  const [discovery, setDiscovery] = useState({ title: "Curated for You", books: [] });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good Morning";
    if (hour < 18) return "Good Afternoon";
    return "Good Evening";
  }, []);

  const fetchHomeData = useCallback(async () => {
    try {
      const offlineBooks = await StorageService.getAllOfflineBooks();

      if (offlineBooks.length > 0) {
        const mostRecent = offlineBooks.find(b => b.progress > 0) || offlineBooks[0];

        if (mostRecent.metadata) {
          const meta = JSON.parse(mostRecent.metadata);
          setReading({
            ...meta,
            progress: mostRecent.progress || 0,
            lastChapter: mostRecent.last_chapter
          });
        }

        const localLibrary = offlineBooks
          .filter(b => b.metadata)
          .map(b => JSON.parse(b.metadata));
        setLibrary(localLibrary);

        setLoading(false);
      }

      const [libRes, discRes] = await Promise.all([
        api.get('/books').catch(() => null),
        api.get('/discovery/today').catch(() => null)
      ]);

      if (libRes?.data) {
        const allSaved = libRes.data?.savedBooks || [];
        const readingItems = allSaved.filter((b: any) => b?.status === 'reading');

        if (readingItems.length > 0 && (!reading || reading.id !== readingItems[0].gutenId)) {
          const heroMeta = await gutendex.get(`/books/${readingItems[0].gutenId}`);
          setReading({ ...readingItems[0], ...heroMeta.data });
        }
      }

      if (discRes?.data) {
        setDiscovery({
          title: discRes.data.sectionTitle || "Editor's Choice",
          books: discRes.data.books || []
        });
      }
    } catch (err) {
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [reading]);

  useEffect(() => { fetchHomeData(); }, []);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#6C63FF" />
      </View>
    );
  }

  const getCover = (item: any) => item?.formats?.["image/jpeg"] || "https://via.placeholder.com/150";

  return (
    <View style={styles.container}>
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <Header location="Home" />

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={fetchHomeData} tintColor="#6C63FF" />}
        >
          <View style={styles.headerSection}>
            <Text style={styles.greeting}>{greeting},</Text>
            <Text style={styles.userName}>{user?.name?.split(' ')[0] || 'Reader'}</Text>
          </View>

          {reading && (
            <View style={styles.heroWrapper}>
              <Text style={styles.sectionTitle}>CONTINUE READING</Text>
              <Pressable
                style={styles.heroCard}
                onPress={() => router.push(`/(stack)/BookDetail/${reading.id || reading.gutenId}`)}
              >
                <Image
                  source={{ uri: getCover(reading) }}
                  style={styles.heroBlur}
                  blurRadius={15}
                />
                <View style={styles.heroOverlay} />

                <View style={styles.heroContent}>
                  <View style={styles.heroText}>
                    <Text style={styles.heroChapter}>{reading.lastChapter || 'Resume Reading'}</Text>
                    <Text style={styles.heroBookTitle} numberOfLines={2}>{reading.title}</Text>

                    <View style={styles.progressSection}>
                      <View style={styles.progressBar}>
                        <View style={[styles.progressFill, { width: `${reading.progress || 0}%` }]} />
                      </View>
                      <Text style={styles.progressText}>{Math.round(reading.progress || 0)}%</Text>
                    </View>
                  </View>

                  <Image source={{ uri: getCover(reading) }} style={styles.heroCover} />
                </View>
              </Pressable>
            </View>
          )}

          {discovery.books.length > 0 && (
            <>
              <View style={styles.sectionHeader}>
                <Text style={styles.heading}>{discovery.title}</Text>
                <Ionicons name="sparkles" size={18} color="#6C63FF" />
              </View>
              <FlatList
                data={discovery.books}
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.horizontalList}
                renderItem={({ item }) => <BookCard book={item} />}
                keyExtractor={(item) => `disc-${item.id}`}
              />
            </>
          )}

          <View style={styles.sectionHeader}>
            <Text style={styles.heading}>Your Library</Text>
            <Pressable onPress={() => router.push("/saved")}>
              <Text style={styles.seeAll}>View All</Text>
            </Pressable>
          </View>
          <FlatList
            data={library}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalList}
            renderItem={({ item }) => <BookCard book={item} />}
            keyExtractor={(item) => `lib-${item.id}`}
            ListEmptyComponent={
              <View style={styles.emptyCard}>
                <Text style={styles.emptyText}>No books downloaded</Text>
              </View>
            }
          />
        </ScrollView>
      </SafeAreaView>
    </View>
  );
};

export default HomeScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#050505' },
  loadingContainer: { flex: 1, backgroundColor: '#050505', justifyContent: 'center', alignItems: 'center' },
  scrollContent: { paddingBottom: 100 },
  headerSection: { paddingHorizontal: 24, marginTop: 20 },
  greeting: { color: '#666', fontSize: 16, fontWeight: '500' },
  userName: { color: '#FFF', fontSize: 32, fontWeight: '800' },

  statsContainer: {
    flexDirection: 'row',
    backgroundColor: '#111',
    marginHorizontal: 20,
    marginTop: 25,
    padding: 18,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#1E1E1E',
    alignItems: 'center'
  },
  statItem: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  statNumber: { color: '#FFF', fontSize: 18, fontWeight: '700' },
  statLabel: { color: '#555', fontSize: 11, fontWeight: '600', marginTop: 2, textTransform: 'uppercase' },
  statDivider: { width: 1, height: 20, backgroundColor: '#222' },

  heroWrapper: { marginTop: 35, paddingHorizontal: 20 },
  sectionTitle: { color: '#444', fontSize: 11, fontWeight: '800', letterSpacing: 1.5, marginBottom: 15 },
  heroCard: { height: 190, borderRadius: 32, overflow: 'hidden', backgroundColor: '#111' },
  heroBlur: { ...StyleSheet.absoluteFillObject, opacity: 0.4 },
  heroOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.3)' },
  heroContent: { flex: 1, flexDirection: 'row', padding: 24, alignItems: 'center' },
  heroText: { flex: 1, paddingRight: 20 },
  heroChapter: { color: '#6C63FF', fontSize: 10, fontWeight: '800', textTransform: 'uppercase', marginBottom: 6 },
  heroBookTitle: { color: '#FFF', fontSize: 22, fontWeight: '700', lineHeight: 28 },
  heroCover: { width: 85, height: 125, borderRadius: 12, borderWidth: 2, borderColor: 'rgba(255,255,255,0.1)' },

  progressSection: { marginTop: 20, flexDirection: 'row', alignItems: 'center' },
  progressBar: { flex: 1, height: 6, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: '#6C63FF' },
  progressText: { color: '#FFF', fontSize: 12, fontWeight: '700', marginLeft: 12 },

  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24, marginTop: 40, marginBottom: 18 },
  heading: { color: '#FFF', fontSize: 22, fontWeight: '700' },
  seeAll: { color: '#6C63FF', fontSize: 14, fontWeight: '600' },
  horizontalList: { paddingLeft: 24, paddingRight: 10 },
  emptyCard: { width: 150, height: 200, borderRadius: 20, borderWidth: 1, borderStyle: 'dashed', borderColor: '#222', justifyContent: 'center', alignItems: 'center' },
  emptyText: { color: '#333', fontSize: 12, fontWeight: '500' }
});
