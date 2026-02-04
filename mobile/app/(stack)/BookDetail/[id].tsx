import React, { useEffect, useState, useCallback } from "react";
import {
  Image,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ActivityIndicator,
  Dimensions,
  Pressable,
  Alert,
  ActionSheetIOS,
  Share,
  Linking,
  Platform,
} from "react-native";
import { BlurView } from "expo-blur";
import { router, useLocalSearchParams } from "expo-router";
import { Feather, Ionicons } from "@expo/vector-icons";
import { useSelector } from "react-redux";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { gutendex, api } from "@/services/api";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

const BookDetail = () => {
  const { id } = useLocalSearchParams();
  const insets = useSafeAreaInsets();
  const isLoggedIn = useSelector((state: any) => state.auth.isAuthenticated);

  const [book, setBook] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isSaved, setIsSaved] = useState(false);
  const [readingStatus, setReadingStatus] = useState<string | null>(null); // New state
  const [summaryExpanded, setSummaryExpanded] = useState(false);

  const fetchBookDetails = useCallback(async () => {
    try {
      setLoading(true);

      // 1. Fetch Metadata
      const res = await gutendex.get(`/books/${id}`);
      if (res.data) setBook(res.data);

      // 2. Check Library Status
      if (isLoggedIn) {
        const statusRes = await api.get('/books');
        const savedList = statusRes.data?.savedBooks || [];

        // Find the specific book in the user's library
        const libraryItem = savedList.find((b: any) => String(b.gutenId) === String(id));

        if (libraryItem) {
          setIsSaved(true);
          setReadingStatus(libraryItem.status); // e.g., 'reading', 'read', 'completed'
        } else {
          setIsSaved(false);
          setReadingStatus(null);
        }
      }
    } catch (err) {
      console.error("Fetch Error:", err);
    } finally {
      setLoading(false);
    }
  }, [id, isLoggedIn]);

  useEffect(() => {
    fetchBookDetails();
  }, [fetchBookDetails]);

  const toggleSave = async () => {
    if (!isLoggedIn) {
      return Alert.alert("Join us", "Sign in to save books to your library.");
    }

    const previousSavedState = isSaved;
    setIsSaved(!previousSavedState);

    try {
      if (previousSavedState) {
        await api.delete(`/saved-books/${id}`);
        setReadingStatus(null);
      } else {
        await api.post('/saved-books', { gutenId: String(id) });
        // Optionally set status to 'saved' or leave null until they start reading
      }
    } catch (err: any) {
      setIsSaved(previousSavedState);
      Alert.alert("Error", "Could not update library.");
    }
  };

  const handleMoreOptions = () => {
    const options = ["Cancel", "Share Book", "Open in Browser"];
    const cancelIndex = 0;

    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options,
          cancelButtonIndex: cancelIndex,
          userInterfaceStyle: 'dark',
        },
        (buttonIndex) => handleAction(buttonIndex)
      );
    } else {
      // Android Fallback using Alert
      Alert.alert(
        "Options",
        book?.title,
        [
          { text: "Cancel", style: "cancel" },
          { text: "Share Book", onPress: () => handleAction(1) },
          { text: "Open in Browser", onPress: () => handleAction(2) },
        ]
      );
    }
  };

  const handleAction = async (index: number) => {
    if (index === 1) {
      await Share.share({
        message: `Reading "${book?.title}" - check it out!`,
        url: `https://www.gutenberg.org/ebooks/${id}`,
      });
    } else if (index === 2) {
      Linking.openURL(`https://www.gutenberg.org/ebooks/${id}`);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="small" color="#6C63FF" />
      </View>
    );
  }

  const imageUrl = book?.formats["image/jpeg"] || "https://via.placeholder.com/300x450";
  const authorName = book?.authors?.[0]?.name?.split(",").reverse().join(" ") || "Unknown Author";

  // Logic for dynamic button text
  const isInProgress = readingStatus === 'reading' || readingStatus === 'read';
  const actionButtonText = isInProgress ? "Continue Reading" : "Start Reading";

  return (
    <View style={styles.mainWrapper}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      <View style={[styles.navHeader, { top: insets.top }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.headerIconButton}>
          <BlurView intensity={40} tint="dark" style={styles.iconBlur}>
            <Feather name="arrow-left" size={22} color="white" />
          </BlurView>
        </TouchableOpacity>

        <TouchableOpacity onPress={handleMoreOptions} style={styles.headerIconButton}>
          <BlurView intensity={40} tint="dark" style={styles.iconBlur}>
            <Feather name="more-vertical" size={22} color="white" />
          </BlurView>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.container}
        contentContainerStyle={{ paddingBottom: 120 + insets.bottom }}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.heroSection, { paddingTop: insets.top + 40 }]}>
          <Image source={{ uri: imageUrl }} style={styles.heroBg} resizeMode="cover" />
          <LinearGradient
            colors={["rgba(0,0,0,0.8)", "rgba(0,0,0,0.2)", "rgba(0,0,0,0.8)", "#000"]}
            stops={[0, 0.4, 0.8, 1]}
            style={styles.heroGradient}
          />

          <View style={styles.coverWrapper}>
            <Image source={{ uri: imageUrl }} style={styles.mainCover} />
            <TouchableOpacity
              activeOpacity={0.9}
              onPress={toggleSave}
              style={styles.heartFab}
            >
              <Ionicons
                name={isSaved ? "heart" : "heart-outline"}
                size={22}
                color={isSaved ? "#FF2D55" : "white"}
              />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.bodyContent}>
          <View style={styles.titleContainer}>
            <Text style={styles.titleText}>{book?.title}</Text>
            <Text style={styles.authorText}>{authorName}</Text>
          </View>

          <View style={styles.statsRow}>
            <View style={styles.statChip}>
              <Feather name="download-cloud" size={14} color="#6C63FF" />
              <Text style={styles.statChipText}>{book?.download_count?.toLocaleString()}</Text>
            </View>
            <View style={styles.statChip}>
              <Feather name="book-open" size={14} color="#6C63FF" />
              <Text style={styles.statChipText}>Classic</Text>
            </View>
            <View style={styles.statChip}>
              <Feather name="globe" size={14} color="#6C63FF" />
              <Text style={styles.statChipText}>{book?.languages?.[0]?.toUpperCase() || 'EN'}</Text>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Storyline</Text>
            <Text style={styles.descriptionText} numberOfLines={summaryExpanded ? undefined : 4}>
              {book?.summaries?.[0] || "No description available for this classic title."}
            </Text>
            <Pressable onPress={() => setSummaryExpanded(!summaryExpanded)} style={styles.readMoreBtn}>
              <Text style={styles.readMoreText}>{summaryExpanded ? "Show Less" : "Read More"}</Text>
            </Pressable>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Categories</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tagScroll}>
              {book?.subjects?.map((s: string, i: number) => (
                <View key={i} style={styles.tagItem}>
                  <Text style={styles.tagLabel}>{s.split(' -- ')[0]}</Text>
                </View>
              ))}
            </ScrollView>
          </View>
        </View>
      </ScrollView>

      <View style={[styles.actionBar, { bottom: insets.bottom || 24 }]}>
        <BlurView intensity={60} tint="dark" style={styles.barBlur}>
          <TouchableOpacity
            onPress={() => router.push(`/(stack)/Reader/${id}`)}
            style={styles.primaryBtn}
            activeOpacity={0.8}
          >
            <Text style={styles.primaryBtnText}>{actionButtonText}</Text>
            <View style={styles.btnIconCircle}>
              <Feather name={isInProgress ? "play" : "chevron-right"} size={20} color="white" />
            </View>
          </TouchableOpacity>
        </BlurView>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  mainWrapper: { flex: 1, backgroundColor: "#000" },
  center: { flex: 1, backgroundColor: "#000", justifyContent: "center", alignItems: "center" },
  container: { flex: 1 },

  navHeader: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 100,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    height: 60,
    alignItems: 'center',
  },
  headerIconButton: { width: 42, height: 42 },
  iconBlur: {
    flex: 1,
    borderRadius: 21,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },

  heroSection: {
    height: SCREEN_HEIGHT * 0.52,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible', // Ensure children can bleed out if needed
  },
  heroBg: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0.45,
    transform: [{ scale: 1.1 }]
  },
  heroGradient: {
    ...StyleSheet.absoluteFillObject,
    bottom: -1, // Bleed slightly into the next section to prevent sub-pixel gaps
  },
  coverWrapper: {
    width: SCREEN_WIDTH * 0.45,
    height: (SCREEN_WIDTH * 0.45) * 1.5,
    borderRadius: 14,
    elevation: 30,
    shadowColor: "#000",
    shadowOpacity: 1,
    shadowRadius: 25,
    shadowOffset: { width: 0, height: 15 },
    zIndex: 10,
  },
  mainCover: { width: '100%', height: '100%', borderRadius: 14, backgroundColor: '#222' },
  heartFab: {
    position: 'absolute',
    bottom: -20,
    right: -20,
    backgroundColor: '#6C63FF',
    width: 52,
    height: 52,
    borderRadius: 26,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 5,
    borderColor: '#000',
    zIndex: 20,
  },

  bodyContent: {
    paddingHorizontal: 24,
    backgroundColor: '#000', // Solid black to match gradient end
    marginTop: -20, // Pull up to meet the gradient
    paddingTop: 40,
    borderTopLeftRadius: 30, // Optional: softened transition
    borderTopRightRadius: 30,
  },
  titleContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  titleText: {
    color: '#FFF',
    fontSize: 26,
    fontWeight: '900',
    textAlign: 'center',
    lineHeight: 34,
  },
  authorText: {
    color: '#6C63FF',
    fontSize: 16,
    marginTop: 8,
    fontWeight: '600',
    opacity: 0.9,
    letterSpacing: 0.5,
  },

  statsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    marginBottom: 35,
  },
  statChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.05)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    gap: 6,
  },
  statChipText: { color: '#FFF', fontSize: 13, fontWeight: '700' },

  section: { marginBottom: 32 },
  sectionTitle: { color: '#FFF', fontSize: 18, fontWeight: '800', marginBottom: 12 },
  descriptionText: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 15,
    lineHeight: 25,
    textAlign: 'left',
  },
  readMoreBtn: { marginTop: 10 },
  readMoreText: { color: '#6C63FF', fontWeight: '800', fontSize: 14 },

  tagScroll: { gap: 8 },
  tagItem: {
    backgroundColor: '#111',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#222',
  },
  tagLabel: { color: '#888', fontSize: 13, fontWeight: '600' },

  actionBar: {
    position: 'absolute',
    left: 20,
    right: 20,
    height: 72,
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  barBlur: { flex: 1, padding: 8 },
  primaryBtn: {
    flex: 1,
    backgroundColor: '#6C63FF',
    borderRadius: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 24,
    paddingRight: 8,
  },
  primaryBtnText: { color: '#FFF', fontSize: 17, fontWeight: '800' },
  btnIconCircle: {
    width: 44,
    height: 44,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default BookDetail;