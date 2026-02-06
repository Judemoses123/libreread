import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  StyleSheet, Platform, View, StatusBar, TextInput, Text, Modal,
  FlatList, Image, Pressable, ActivityIndicator, ScrollView,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSelector } from 'react-redux';

// Services & Components
import Header from '@/components/Header';
import LoginModal from '@/components/LoginModal';
import { gutendex, api } from '../../services/api';
import { StorageService } from '@/services/StorageService';

const GENRES = [
  "War", "Fantasy", "Mystery", "Science Fiction", "Adventure",
  "Poetry", "Romance", "Horror", "Drama", "Short Stories",
  "Fairy Tales", "Mythology", "Essays", "Philosophy", "Science",
  "Travel", "Western", "Religion", "Politics", "Satire",
  "Biography", "Autobiography", "Historical Fiction"
];

const EXPLORE_CACHE_KEY = "explore_feed";

export default function Explore() {
  const isLoggedIn = useSelector((state: any) => state.auth?.isAuthenticated);

  // UI State
  const [showFilters, setShowFilters] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [isFetching, setIsFetching] = useState(false);
  const [isOffline, setIsOffline] = useState(false);

  // Data State
  const [books, setBooks] = useState<any[]>([]);
  const [savedBooks, setSavedBooks] = useState<Set<string>>(new Set());
  const [selectedGenres, setSelectedGenres] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  /**
   * 1. SYNC LOCAL SAVED STATE
   * Uses getAllOfflineBooks to sync the "Hearts" from SQLite instantly.
   */
  const syncLocalStatus = useCallback(async () => {
    try {
      const localSaved = await StorageService.getAllOfflineBooks();
      const localIds = new Set(localSaved.map(b => String(b.id)));
      setSavedBooks(localIds);

      // If online, reconcile with Cloud
      if (isLoggedIn) {
        const res = await api.get("/books");
        const cloudIds = res.data.savedBooks.map((b: any) => String(b.gutenId));
        setSavedBooks(new Set(cloudIds));
      }
    } catch (err) {
      setIsOffline(true);
    }
  }, [isLoggedIn]);

  /**
   * 2. FETCH BOOKS FROM GUTENDEX
   * Implements Stale-While-Revalidate using generic setCache/getCache.
   */
  const fetchBooks = useCallback(async (pageNum: number, isInitial = false) => {
    if (isFetching) return;
    setIsFetching(true);

    // Initial Load: Try to hydrate from cache first
    if (isInitial) {
      const cached = await StorageService.getCache<any[]>(EXPLORE_CACHE_KEY);
      if (cached) {
        setBooks(cached);
      }
    }

    try {
      const res = await gutendex.get(`/books/?page=${pageNum}`);
      const newBooks = res.data.results;

      setBooks(prev => {
        const combined = pageNum === 1 ? newBooks : [...prev, ...newBooks];
        // Cache top pages for offline browsing
        if (pageNum <= 2) StorageService.setCache(EXPLORE_CACHE_KEY, combined);
        return combined;
      });
      setIsOffline(false);
    } catch (err) {
      setIsOffline(true);
      // Fallback to cache if network fails on first load
      if (isInitial && books.length === 0) {
        const cachedFallback = await StorageService.getCache<any[]>(EXPLORE_CACHE_KEY);
        if (cachedFallback) setBooks(cachedFallback);
      }
    } finally {
      setIsFetching(false);
    }
  }, [isFetching, books.length]);

  useEffect(() => {
    syncLocalStatus();
    fetchBooks(1, true);
  }, [isLoggedIn]);

  /**
   * 3. TOGGLE SAVE (Optimistic)
   * Uses saveBookMetadata for instant persistence without the TXT download.
   */
  const toggleSave = async (book: any) => {
    if (!isLoggedIn) {
      setLoginOpen(true);
      return;
    }

    const bookIdStr = String(book.id);
    const alreadySaved = savedBooks.has(bookIdStr);

    // Optimistic Update
    setSavedBooks(prev => {
      const next = new Set(prev);
      alreadySaved ? next.delete(bookIdStr) : next.add(bookIdStr);
      return next;
    });

    try {
      if (alreadySaved) {
        await StorageService.deleteOfflineBook(bookIdStr);
        await api.delete(`/books/${bookIdStr}`);
      } else {
        // Save to SQLite instantly so it appears in Library
        await StorageService.saveBookMetadata(book);
        await api.post("/books", { gutenId: book.id });
      }
    } catch (err) {
      console.log("Offline: Save/Delete queued for sync.");
    }
  };

  /**
   * 4. FILTERED DATA
   */
  const filteredData = useMemo(() => {
    return books.filter(b => {
      const matchesSearch = b.title.toLowerCase().includes(search.toLowerCase()) ||
        b.authors?.some((a: any) => a.name.toLowerCase().includes(search.toLowerCase()));

      const matchesGenre = selectedGenres.length === 0 ||
        selectedGenres.some(g => (b.bookshelves || []).includes(g) || (b.subjects || []).includes(g));

      return matchesSearch && matchesGenre;
    });
  }, [books, search, selectedGenres]);

  const toggleGenre = (genre: string) => {
    setSelectedGenres(prev =>
      prev.includes(genre) ? prev.filter(g => g !== genre) : [...prev, genre]
    );
  };

  const renderBookItem = ({ item }: { item: any }) => {
    const isSaved = savedBooks.has(String(item.id));
    const downloadCount = item.download_count > 1000
      ? `${(item.download_count / 1000).toFixed(1)}k`
      : item.download_count;

    return (
      <Pressable
        onPress={() => router.push(`/(stack)/BookDetail/${item.id}`)}
        style={styles.bookCard}
      >
        <View style={styles.imageWrapper}>
          <Image source={{ uri: item.formats['image/jpeg'] }} style={styles.bookCover} />
          <View style={styles.cardOverlay}>
            <Pressable onPress={() => toggleSave(item)} style={styles.heartButton}>
              <Ionicons
                name={isSaved ? "heart" : "heart-outline"}
                size={18}
                color={isSaved ? "#FF2D55" : "white"}
              />
            </Pressable>
            <View style={styles.badgeContainer}>
              <View style={styles.langBadge}>
                <Text style={styles.badgeText}>{(item.languages?.[0] || 'EN').toUpperCase()}</Text>
              </View>
            </View>
          </View>
        </View>

        <View style={styles.infoContainer}>
          <Text style={styles.bookTitle} numberOfLines={2}>{item.title}</Text>
          <Text style={styles.bookAuthor} numberOfLines={1}>
            {item.authors?.[0]?.name || "Unknown Author"}
          </Text>
          <View style={styles.metaRow}>
            <View style={styles.metaItem}>
              <Ionicons name="download-outline" size={12} color="#6C63FF" />
              <Text style={styles.metaText}>{downloadCount}</Text>
            </View>
            <View style={styles.metaSeparator} />
            <View style={styles.metaItem}>
              <MaterialCommunityIcons name="book-open-variant" size={12} color="#6C63FF" />
              <Text style={styles.metaText}>Free</Text>
            </View>
          </View>
        </View>
      </Pressable>
    );
  };

  return (
    <View style={styles.container}>
      <Header location="Explore" />
      <StatusBar barStyle="light-content" />

      {isOffline && (
        <View style={styles.offlineBanner}>
          <Ionicons name="cloud-offline" size={12} color="#AAA" />
          <Text style={styles.offlineText}>Offline Mode - Showing Cached Books</Text>
        </View>
      )}

      {/* Search & Filter Controls */}
      <View style={styles.searchSection}>
        <View style={styles.searchBarWrapper}>
          <Ionicons name="search" size={18} color="#666" />
          <TextInput
            placeholder="Titles, authors..."
            placeholderTextColor="#555"
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
          />
          {search.length > 0 && (
            <Pressable onPress={() => setSearch("")}>
              <Ionicons name="close-circle" size={18} color="#666" />
            </Pressable>
          )}
        </View>
        <Pressable onPress={() => setShowFilters(true)} style={styles.filterToggle}>
          <Ionicons name="options-outline" size={22} color="white" />
        </Pressable>
      </View>

      {/* Horizontal Fast Genre Picker */}
      <View style={{ height: 50 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.genreScroller}>
          {GENRES.slice(0, 12).map(g => (
            <Pressable
              key={g}
              onPress={() => toggleGenre(g)}
              style={[styles.genreChip, selectedGenres.includes(g) && styles.genreChipActive]}
            >
              <Text style={[styles.genreChipText, selectedGenres.includes(g) && styles.genreChipTextActive]}>{g}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      <FlatList
        data={filteredData}
        numColumns={2}
        keyExtractor={item => String(item.id)}
        renderItem={renderBookItem}
        contentContainerStyle={styles.listPadding}
        onEndReached={() => {
          if (!isOffline && !isFetching) {
            const next = page + 1;
            setPage(next);
            fetchBooks(next);
          }
        }}
        onEndReachedThreshold={0.5}
        ListFooterComponent={isFetching ? <ActivityIndicator color="#6C63FF" style={{ margin: 20 }} /> : null}
      />

      {/* Genre Filter Modal */}
      <Modal visible={showFilters} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.bottomSheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Filter by Genre</Text>
              <Pressable onPress={() => setShowFilters(false)}>
                <Ionicons name="close" size={24} color="white" />
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={styles.sheetGrid}>
              {GENRES.map(item => (
                <Pressable
                  key={item}
                  onPress={() => toggleGenre(item)}
                  style={[styles.gridChip, selectedGenres.includes(item) && styles.gridChipActive]}
                >
                  <Text style={[styles.gridChipText, selectedGenres.includes(item) && styles.gridChipTextActive]}>{item}</Text>
                </Pressable>
              ))}
            </ScrollView>
            <Pressable style={styles.applyButton} onPress={() => setShowFilters(false)}>
              <Text style={styles.applyButtonText}>Show Results</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <LoginModal visible={loginOpen} onClose={() => setLoginOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#050505', paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0 },
  offlineBanner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#1A1A1A', paddingVertical: 6, gap: 8 },
  offlineText: { color: '#AAA', fontSize: 11, fontWeight: '600' },
  searchSection: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 12 },
  searchBarWrapper: { flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: '#111', paddingHorizontal: 12, height: 48, borderRadius: 12, borderWidth: 1, borderColor: '#1A1A1A' },
  searchInput: { flex: 1, marginLeft: 8, color: 'white', fontSize: 15 },
  filterToggle: { width: 48, height: 48, backgroundColor: '#111', borderRadius: 12, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: '#1A1A1A' },
  genreScroller: { paddingHorizontal: 16, gap: 8, alignItems: 'center' },
  genreChip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: '#111', borderWidth: 1, borderColor: '#222' },
  genreChipActive: { backgroundColor: '#6C63FF', borderColor: '#6C63FF' },
  genreChipText: { color: '#666', fontSize: 13, fontWeight: '600' },
  genreChipTextActive: { color: 'white' },
  listPadding: { padding: 8, paddingBottom: 100 },
  bookCard: { flex: 1, margin: 8, maxWidth: '46%', backgroundColor: '#0F0F0F', borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: '#1A1A1A' },
  imageWrapper: { width: '100%', aspectRatio: 0.75, backgroundColor: '#111' },
  bookCover: { width: '100%', height: '100%', resizeMode: 'cover' },
  cardOverlay: { ...StyleSheet.absoluteFillObject, padding: 8, justifyContent: 'space-between' },
  heartButton: { alignSelf: 'flex-end', backgroundColor: 'rgba(0,0,0,0.6)', padding: 6, borderRadius: 10 },
  badgeContainer: { flexDirection: 'row', gap: 4 },
  langBadge: { backgroundColor: 'rgba(108, 99, 255, 0.85)', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  badgeText: { color: 'white', fontSize: 10, fontWeight: '800' },
  infoContainer: { padding: 10 },
  bookTitle: { color: 'white', fontSize: 13, fontWeight: '700', lineHeight: 18 },
  bookAuthor: { color: '#666', fontSize: 11, marginTop: 2, fontWeight: '500' },
  metaRow: { flexDirection: 'row', alignItems: 'center', marginTop: 8, gap: 8 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { color: '#888', fontSize: 11, fontWeight: '600' },
  metaSeparator: { width: 3, height: 3, borderRadius: 2, backgroundColor: '#333' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'flex-end' },
  bottomSheet: { backgroundColor: '#0A0A0A', borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: 24, maxHeight: '80%', borderWidth: 1, borderColor: '#1A1A1A' },
  sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  sheetTitle: { color: 'white', fontSize: 20, fontWeight: '800' },
  sheetGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingBottom: 30 },
  gridChip: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 14, backgroundColor: '#111', borderWidth: 1, borderColor: '#222' },
  gridChipActive: { backgroundColor: '#6C63FF20', borderColor: '#6C63FF' },
  gridChipText: { color: '#666', fontSize: 14, fontWeight: '500' },
  gridChipTextActive: { color: '#6C63FF', fontWeight: '700' },
  applyButton: { backgroundColor: '#6C63FF', paddingVertical: 16, borderRadius: 16, alignItems: 'center', marginTop: 10 },
  applyButtonText: { color: 'white', fontWeight: '800', fontSize: 16 }
});