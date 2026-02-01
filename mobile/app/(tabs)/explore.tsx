import {
  StyleSheet,
  Platform,
  View,
  StatusBar,
  TextInput,
  Button,
  Text,
  Modal,
  TouchableOpacity,
  FlatList,
  Image,
  Pressable,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Header from '@/components/Header';
import { useEffect, useRef, useState, useCallback } from 'react';
import api from '../../services/api';
import { router } from 'expo-router';

const genres = [
  "War", "Fantasy", "Mystery", "Science Fiction", "Adventure",
  "Poetry", "Romance", "Horror", "Drama", "Short Stories",
  "Fairy Tales", "Mythology", "Essays", "Philosophy", "Science",
  "Travel", "Western", "Religion", "Politics", "Satire",
  "Biography", "Autobiography", "Historical Fiction",
  "Children's Literature", "Education"
];

export default function TabTwoScreen() {
  const [showFilters, setShowFilters] = useState(false);
  const [selectedGenres, setSelectedGenres] = useState<string[]>([]);
  const [books, setBooks] = useState<any[]>([]);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [isFetching, setIsFetching] = useState(false);

  const toggleGenre = (genre: string) => {
    setSelectedGenres((prev) =>
      prev.includes(genre) ? prev.filter((g) => g !== genre) : [...prev, genre]
    );
  }

  const getBooks = useCallback(async () => {
    if (isFetching) return;
    setIsFetching(true);
    try {
      const response = await api.get(`/books/?page=${page}`);
      if (response.status === 200) {
        setBooks((prev) => {
          const existingIds = new Set(prev.map((book) => book.id));
          const newBooks = response.data.results.filter((book: any) => !existingIds.has(book.id));
          return [...prev, ...newBooks];
        });
      }
    } catch (error) {
      console.log("Error fetching books:", error);
    } finally {
      setIsFetching(false);
    }
  }, [page, isFetching]);


  const filteredBooks = useCallback(() => {
    return books.filter((b) => {
      const titleMatch = b?.title?.toLowerCase().includes(search.toLowerCase());
      const genreMatch =
        selectedGenres.length === 0 ||
        selectedGenres.some((genre) =>
          (b?.bookshelves || []).includes(genre) ||
          (b?.subjects || []).includes(genre)
        );
      return titleMatch && genreMatch;
    });
  }, [books, search, selectedGenres]);

  const getRandomColor = () => {
    const hue = Math.floor(Math.random() * 360);
    return `hsl(${hue}, 50%, 50%)`;
  };

  const genreColors = useRef<{ [key: string]: string }>({});

  useEffect(() => {
    genres.forEach((genre) => {
      if (!genreColors.current[genre]) {
        genreColors.current[genre] = getRandomColor();
      }
    });
  }, []);

  useEffect(() => {
    getBooks();
  }, [getBooks]);

  const renderBookItem = ({ item }: { item: any }) => (
    <Pressable onPress={() => router.push(`/(stack)/BookDetail/${item.id}`)} style={styles.listItem}>
      <Image source={{ uri: item.formats['image/jpeg'] }} style={styles.coverImage} />
      <Text style={styles.listTitle} numberOfLines={2}>{item.title}</Text>
    </Pressable>
  );

  return (
    <View style={styles.container}>
      <Header location="Explore" />
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color="#999" style={styles.searchIcon} />
        <TextInput
          placeholder="Search"
          placeholderTextColor="#999"
          style={styles.searchBar}
          value={search}
          onChangeText={setSearch}
        />
      </View>

      <View style={styles.toolbarContainer}>
        <Pressable onPress={() => setShowFilters(true)} style={styles.filterButton}>
          <Text style={styles.filterButtonText}>
            {`Filter${selectedGenres.length ? ` (${selectedGenres.length})` : ""}`}
          </Text>
        </Pressable>
      </View>

      <Modal
        visible={showFilters}
        transparent
        animationType="fade"
        onRequestClose={() => setShowFilters(false)}
      >
        <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPressOut={() => setShowFilters(false)}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Genre</Text>
            <View style={styles.genreList}>
              {genres.map((item) => {
                const isSelected = selectedGenres.includes(item);
                const backgroundColor = isSelected ? '#fff' : genreColors.current[item];
                const textColor = isSelected ? '#000' : '#fff';
                return (
                  <TouchableOpacity
                    key={item}
                    onPress={() => toggleGenre(item)}
                    style={[styles.genreCard, { backgroundColor, borderColor: isSelected ? '#fff' : 'transparent' }]}
                  >
                    <Text style={[styles.genreText, { color: textColor }]}>{item}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <Button title="Close" onPress={() => setShowFilters(false)} />
          </View>
        </TouchableOpacity>
      </Modal>

      <FlatList
        data={filteredBooks()}
        numColumns={2}
        keyExtractor={(item) => item.id?.toString()}
        style={styles.libraryList}
        renderItem={renderBookItem}
        onEndReachedThreshold={0.5}
        onEndReached={() => setPage((prev) => prev + 1)}
        ListFooterComponent={
          isFetching ?
            <Text style={{ color: "white", textAlign: 'center' }}>Loading...</Text> :
            <Text></Text>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
    backgroundColor: '#0A0A0A',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    margin: 16,
    paddingHorizontal: 12,
    backgroundColor: '#1C1C1E',
    borderRadius: 50,
    elevation: 5,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchBar: {
    flex: 1,
    height: 40,
    color: 'white',
    fontSize: 16,
  },
  toolbarContainer: {
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  filterButton: {
    backgroundColor: 'cornflowerblue',
    padding: 8,
    borderRadius: 8,
    alignItems: 'center',
  },
  filterButtonText: {
    color: 'white',
    fontSize: 16,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#1C1C1E',
    borderRadius: 16,
    padding: 16,
    width: 350,
    maxHeight: '80%',
  },
  modalTitle: {
    color: '#fff',
    fontSize: 18,
    marginBottom: 10,
    textAlign: 'center',
  },
  genreList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  genreCard: {
    margin: 4,
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: 100,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    alignSelf: 'flex-start',
  },
  genreText: {
    fontSize: 14,
    fontWeight: '600',
  },
  listItem: {
    flex: 1,
    margin: 8,
    backgroundColor: '#1C1C1E',
    borderRadius: 10,
    padding: 10,
    alignItems: 'center',
  },
  listTitle: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 18,
    width: 100,
  },
  libraryList: {
    paddingHorizontal: 8,
  },
  coverImage: {
    width: 120,
    aspectRatio: 3 / 4,
    resizeMode: 'contain',
  },
});
