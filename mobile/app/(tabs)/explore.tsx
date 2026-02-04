import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  StyleSheet,
  Platform,
  View,
  StatusBar,
  TextInput,
  Text,
  Modal,
  FlatList,
  Image,
  Pressable,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import Header from '@/components/Header';
import { gutendex, api } from '../../services/api';
import { router } from 'expo-router';
import { useSelector } from 'react-redux';
import LoginModal from '@/components/LoginModal';

const genres = [
  "War", "Fantasy", "Mystery", "Science Fiction", "Adventure",
  "Poetry", "Romance", "Horror", "Drama", "Short Stories",
  "Fairy Tales", "Mythology", "Essays", "Philosophy", "Science",
  "Travel", "Western", "Religion", "Politics", "Satire",
  "Biography", "Autobiography", "Historical Fiction"
];

export default function Explore() {
  const isLoggedIn = useSelector((state: any) => state.auth?.isAuthenticated);

  const [showFilters, setShowFilters] = useState(false);
  const [selectedGenres, setSelectedGenres] = useState<string[]>([]);
  const [books, setBooks] = useState<any[]>([]);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [isFetching, setIsFetching] = useState(false);
  const [savedBooks, setSavedBooks] = useState<Set<number>>(new Set());
  const [loginOpen, setLoginOpen] = useState(false);

  const toggleGenre = (genre: string) => {
    setSelectedGenres(prev =>
      prev.includes(genre) ? prev.filter(g => g !== genre) : [...prev, genre]
    );
  };

  const getBooks = useCallback(async () => {
    if (isFetching) return;
    setIsFetching(true);
    try {
      const res = await gutendex.get(`/books/?page=${page}`);
      const newBooks = res.data.results;
      setBooks(prev => {
        const existing = new Set(prev.map(b => b.id));
        return [...prev, ...newBooks.filter(b => !existing.has(b.id))];
      });
    } catch (err) {
      console.error("Fetch failed:", err);
    } finally {
      setIsFetching(false);
    }
  }, [page]);

  const fetchSavedBooks = async () => {
    if (!isLoggedIn) return;
    try {
      const res = await api.get("/books");
      const ids = new Set(res.data.savedBooks.map((b: any) => b.gutenId));
      setSavedBooks(ids);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => { getBooks(); }, [getBooks]);
  useEffect(() => { fetchSavedBooks(); }, [isLoggedIn]);

  const toggleSave = async (gutenId: number) => {
    if (!isLoggedIn) {
      setLoginOpen(true);
      return;
    }
    const isSaved = savedBooks.has(gutenId);
    setSavedBooks(prev => {
      const copy = new Set(prev);
      isSaved ? copy.delete(gutenId) : copy.add(gutenId);
      return copy;
    });
    try {
      isSaved ? await api.delete(`/books/${gutenId}`) : await api.post("/books", { gutenId });
    } catch (err) {
      setSavedBooks(prev => {
        const copy = new Set(prev);
        isSaved ? copy.add(gutenId) : copy.delete(gutenId);
        return copy;
      });
    }
  };

  const filteredData = useMemo(() => {
    return books.filter(b => {
      const titleMatch = b.title.toLowerCase().includes(search.toLowerCase());
      const genreMatch = selectedGenres.length === 0 ||
        selectedGenres.some(g => (b.bookshelves || []).includes(g) || (b.subjects || []).includes(g));
      return titleMatch && genreMatch;
    });
  }, [books, search, selectedGenres]);

  const renderBookItem = ({ item }: { item: any }) => {
    const isSaved = savedBooks.has(item.id);
    const downloadCount = item.download_count > 1000 
      ? `${(item.download_count / 1000).toFixed(1)}k` 
      : item.download_count;

    return (
      <Pressable onPress={() => router.push(`/(stack)/BookDetail/${item.id}`)} style={styles.bookCard}>
        <View style={styles.imageWrapper}>
          <Image 
            source={{ uri: item.formats['image/jpeg'] }} 
            style={styles.bookCover} 
          />
          <View style={styles.cardOverlay}>
            <Pressable onPress={() => toggleSave(item.id)} style={styles.heartButton}>
              <Ionicons name={isSaved ? "heart" : "heart-outline"} size={18} color={isSaved ? "#FF2D55" : "white"} />
            </Pressable>
            
            {/* Metadata Badges inside image for a cleaner look */}
            <View style={styles.badgeContainer}>
               <View style={styles.langBadge}>
                  <Text style={styles.badgeText}>{(item.languages?.[0] || 'en').toUpperCase()}</Text>
               </View>
            </View>
          </View>
        </View>

        <View style={styles.infoContainer}>
          <Text style={styles.bookTitle} numberOfLines={2}>{item.title}</Text>
          <Text style={styles.bookAuthor} numberOfLines={1}>{item.authors?.[0]?.name || "Unknown Author"}</Text>
          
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

      <View style={styles.searchSection}>
        <View style={styles.searchBarWrapper}>
          <Ionicons name="search" size={18} color="#666" />
          <TextInput
            placeholder="Search titles, authors..."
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

      <View style={{ height: 50 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.genreScroller}>
          {genres.slice(0, 10).map(g => (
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
        keyExtractor={item => item.id.toString()}
        renderItem={renderBookItem}
        contentContainerStyle={styles.listPadding}
        onEndReached={() => setPage(p => p + 1)}
        onEndReachedThreshold={0.5}
        ListFooterComponent={isFetching ? <ActivityIndicator color="#6C63FF" style={{ margin: 20 }} /> : null}
      />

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
              {genres.map(item => (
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

  /* Search Section */
  searchSection: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 12 },
  searchBarWrapper: { flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: '#111', paddingHorizontal: 12, height: 48, borderRadius: 12, borderWidth: 1, borderColor: '#1A1A1A' },
  searchInput: { flex: 1, marginLeft: 8, color: 'white', fontSize: 15 },
  filterToggle: { width: 48, height: 48, backgroundColor: '#111', borderRadius: 12, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: '#1A1A1A' },

  /* Genre Scroller */
  genreScroller: { paddingHorizontal: 16, gap: 8, alignItems: 'center' },
  genreChip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: '#111', borderWidth: 1, borderColor: '#222' },
  genreChipActive: { backgroundColor: '#6C63FF', borderColor: '#6C63FF' },
  genreChipText: { color: '#666', fontSize: 13, fontWeight: '600' },
  genreChipTextActive: { color: 'white' },

  /* Book Grid */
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

  /* Bottom Sheet Modal */
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'flex-end' },
  bottomSheet: { backgroundColor: '#0A0A0A', borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: 24, maxHeight: '80%', borderWidth: 1, borderColor: '#1A1A1A' },
  sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  sheetTitle: { color: 'white', fontSize: 20, fontWeight: '800' },
  sheetGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingBottom: 30 },
  gridChip: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 14, backgroundColor: '#111', borderWidth: 1, borderColor: '#222' },
  gridChipActive: { backgroundColor: '#6C63FF20', borderColor: '#6C63FF' },
  gridChipText: { color: '#666', fontSize: 14, fontWeight: '500' },
  gridChipTextActive: { color: '#6C63FF', fontWeight: '700' },
  applyButton: { backgroundColor: '#6C63FF', paddingVertical: 16, borderRadius: 16, alignItems: 'center', shadowColor: '#6C63FF', shadowOpacity: 0.3, shadowRadius: 10, elevation: 5 },
  applyButtonText: { color: 'white', fontWeight: '800', fontSize: 16 }
});