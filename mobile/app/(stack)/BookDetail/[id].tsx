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
import { StorageService } from "@/services/StorageService";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

const BookDetail = () => {
  const { id } = useLocalSearchParams();
  const insets = useSafeAreaInsets();
  const isLoggedIn = useSelector((state: any) => state.auth.isAuthenticated);

  const [book, setBook] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isSaved, setIsSaved] = useState(false);
  const [readingStatus, setReadingStatus] = useState<string | null>(null);
  const [summaryExpanded, setSummaryExpanded] = useState(false);
  const [isDownloaded, setIsDownloaded] = useState(false);
  const [downloading, setDownloading] = useState(false);

  /**
   * Enhanced fetch logic: Checks if the file is physically on the disk
   * before trusting the Database entry.
   */
  const fetchBookDetails = useCallback(async () => {
    try {
      setLoading(true);

      // 1. Priority: Check Offline Storage with "Self-Healing"
      // This helper (added to your StorageService) verifies the file exists on disk
      const localData = await StorageService.getOfflineBook(String(id));

      if (localData) {
        // Only consider it downloaded if the localUri is valid and verified
        setIsDownloaded(!!localData.localUri);
        
        if (localData.metadata) {
          try {
            setBook(JSON.parse(localData.metadata));
          } catch (e) { console.error("Metadata parse error", e); }
        }
        setReadingStatus(localData.progress > 0 ? 'reading' : 'to-read');
      }

      // 2. Fetch Fresh Metadata & Sync Status (Only if online)
      try {
        const [gutRes, savedRes] = await Promise.all([
          gutendex.get(`/books/${id}`),
          isLoggedIn ? api.get(`/books/check/${id}`).catch(() => null) : Promise.resolve(null)
        ]);

        if (gutRes.data) {
          setBook(gutRes.data);
          // Sync fresh metadata to local storage if the book is tracked locally
          if (localData) {
             const db = await StorageService.initDB();
             await db.runAsync(
               'UPDATE offline_books SET metadata = ? WHERE id = ?',
               [JSON.stringify(gutRes.data), String(id)]
             );
          }
        }

        if (savedRes?.data) {
          setIsSaved(savedRes.data.isSaved);
          setReadingStatus(savedRes.data.status);
        }
      } catch (netErr) {
        console.log("Offline or API error. Using verified local cache.");
      }

    } catch (err) {
      console.error("Critical Fetch Error:", err);
    } finally {
      setLoading(false);
    }
  }, [id, isLoggedIn]);

  useEffect(() => {
    fetchBookDetails();
  }, [fetchBookDetails]);

  const saveToCloud = async () => {
    const res = await api.post('/books', { gutenId: String(id) });
    setIsSaved(true);
    setReadingStatus('to-read');
    return res.data;
  };

  const handleDownload = async () => {
    if (!isLoggedIn) return Alert.alert("Sign In", "Please sign in to save books.");
    if (isDownloaded) return Alert.alert("Available Offline", "This book is already downloaded.");

    setDownloading(true);
    try {
      if (!isSaved) await saveToCloud();

      // Priority to HTML for better WebView rendering, fallback to UTF-8 text
      const textUrl = book?.formats["text/html"] || book?.formats["text/plain; charset=utf-8"];
      if (!textUrl) throw new Error("No readable format available");

      await StorageService.downloadBook(book, textUrl);
      setIsDownloaded(true);
      Alert.alert("Success", "Book available offline.");
    } catch (err) {
      console.error("Download Task Error:", err);
      Alert.alert("Error", "Could not complete download.");
    } finally {
      setDownloading(false);
    }
  };

  const toggleSave = async () => {
    if (!isLoggedIn) return Alert.alert("Sign In", "Please sign in to save books.");

    if (isSaved) {
      const alertMsg = isDownloaded
        ? "Removing this from your library will also delete the offline download."
        : "Remove this book from your library?";

      Alert.alert("Remove Book", alertMsg, [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: async () => {
            try {
              await api.delete(`/books/${id}`);
              if (isDownloaded) {
                await StorageService.deleteOfflineBook(String(id));
                setIsDownloaded(false);
              }
              setIsSaved(false);
              setReadingStatus(null);
            } catch (err) {
              Alert.alert("Error", "Failed to remove book.");
            }
          },
        },
      ]);
    } else {
      try {
        await saveToCloud();
      } catch (err) {
        Alert.alert("Error", "Could not save book.");
      }
    }
  };

  const handleMoreOptions = () => {
    const options = ["Cancel", "Share Book"];
    if (isDownloaded) options.push("Delete Download (Keep in Library)");
    options.push("Open in Browser");

    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        { options, cancelButtonIndex: 0, destructiveButtonIndex: isDownloaded ? 2 : undefined, userInterfaceStyle: 'dark' },
        (idx) => handleAction(idx, options[idx])
      );
    } else {
      Alert.alert("Options", book?.title, options.map((opt, i) => ({
        text: opt,
        style: opt.includes("Delete") ? "destructive" : "default",
        onPress: () => handleAction(i, opt)
      })));
    }
  };

  const handleAction = async (index: number, label: string) => {
    if (label === "Share Book") {
      await Share.share({ message: `Reading "${book?.title}"`, url: `https://www.gutenberg.org/ebooks/${id}` });
    } else if (label === "Open in Browser") {
      Linking.openURL(`https://www.gutenberg.org/ebooks/${id}`);
    } else if (label === "Delete Download (Keep in Library)") {
      try {
        // This only removes the file, keeps metadata/progress in DB
        await StorageService.deleteOfflineBook(String(id));
        setIsDownloaded(false);
        Alert.alert("Removed", "Download deleted. Book remains in library.");
      } catch (e) { console.log(e); }
    }
  };

  if (loading && !book) return (
    <View style={styles.center}><ActivityIndicator size="small" color="#6C63FF" /></View>
  );

  const imageUrl = book?.formats["image/jpeg"] || "https://via.placeholder.com/300x450";
  const authorName = book?.authors?.[0]?.name?.split(",").reverse().join(" ") || "Unknown Author";
  const isInProgress = readingStatus === 'reading' || readingStatus === 'read';

  return (
    <View style={styles.mainWrapper}>
      <StatusBar barStyle="light-content" translucent />

      <View style={[styles.navHeader, { top: insets.top }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.headerIconButton}>
          <BlurView intensity={20} tint="dark" style={styles.iconBlur}>
            <Feather name="arrow-left" size={22} color="white" />
          </BlurView>
        </TouchableOpacity>
        <TouchableOpacity onPress={handleMoreOptions} style={styles.headerIconButton}>
          <BlurView intensity={20} tint="dark" style={styles.iconBlur}>
            <Feather name="more-vertical" size={22} color="white" />
          </BlurView>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 120 + insets.bottom }}>
        <View style={styles.heroSection}>
          <Image source={{ uri: imageUrl }} style={styles.heroBg} resizeMode="cover" />
          <LinearGradient colors={["rgba(0,0,0,0.8)", "rgba(0,0,0,0.2)", "#000"]} style={styles.heroGradient} />
          <View style={styles.coverWrapper}>
            <Image source={{ uri: imageUrl }} style={styles.mainCover} />
            <TouchableOpacity onPress={toggleSave} style={styles.heartFab}>
              <Ionicons name={isSaved ? "heart" : "heart-outline"} size={22} color={isSaved ? "#FF2D55" : "white"} />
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
              <Feather name="globe" size={14} color="#6C63FF" />
              <Text style={styles.statChipText}>{book?.languages?.[0]?.toUpperCase() || 'EN'}</Text>
            </View>
          </View>

          <Pressable
            onPress={handleDownload}
            disabled={downloading}
            style={[styles.downloadCard, isDownloaded && styles.downloadCardActive]}
          >
            <View style={styles.downloadIconBox}>
              {downloading ? (
                <ActivityIndicator size="small" color="#6C63FF" />
              ) : (
                <Feather
                  name={isDownloaded ? "check-circle" : "download"}
                  size={20}
                  color={isDownloaded ? "#34C759" : "#6C63FF"}
                />
              )}
            </View>
            <View style={styles.downloadTextBox}>
              <Text style={styles.downloadTitle}>{isDownloaded ? "Offline Ready" : "Download Offline"}</Text>
              <Text style={styles.downloadSub}>{isDownloaded ? "Stored locally with metadata" : "Save to library & read without internet"}</Text>
            </View>
          </Pressable>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Storyline</Text>
            <Text style={styles.descriptionText} numberOfLines={summaryExpanded ? undefined : 4}>
              {book?.summaries?.[0] || "No description available for this classic title."}
            </Text>
            <Pressable onPress={() => setSummaryExpanded(!summaryExpanded)} style={styles.readMoreBtn}>
              <Text style={styles.readMoreText}>{summaryExpanded ? "Show Less" : "Read More"}</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>

      <View style={[styles.actionBar, { bottom: insets.bottom || 24 }]}>
        <BlurView intensity={60} tint="dark" style={styles.barBlur}>
          <TouchableOpacity onPress={() => router.push(`/(stack)/Reader/${id}`)} style={styles.primaryBtn}>
            <Text style={styles.primaryBtnText}>{isInProgress ? "Continue Reading" : "Start Reading"}</Text>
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
  navHeader: { position: 'absolute', left: 0, right: 0, zIndex: 100, flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20, height: 60, alignItems: 'center' },
  headerIconButton: { width: 40, height: 40 },
  iconBlur: { flex: 1, borderRadius: 20, justifyContent: 'center', alignItems: 'center', overflow: 'hidden' },
  heroSection: { height: SCREEN_HEIGHT * 0.48, width: '100%', justifyContent: 'center', alignItems: 'center' },
  heroBg: { ...StyleSheet.absoluteFillObject, opacity: 0.45 },
  heroGradient: { ...StyleSheet.absoluteFillObject },
  coverWrapper: { width: 160, height: 240, borderRadius: 14, elevation: 30, shadowColor: "#000", shadowOpacity: 1, shadowRadius: 25 },
  mainCover: { width: '100%', height: '100%', borderRadius: 14, backgroundColor: '#222' },
  heartFab: { position: 'absolute', bottom: -15, right: -15, backgroundColor: '#6C63FF', width: 48, height: 48, borderRadius: 24, justifyContent: 'center', alignItems: 'center', borderWidth: 4, borderColor: '#000' },
  bodyContent: { paddingHorizontal: 24, marginTop: -20 },
  titleContainer: { alignItems: 'center', marginBottom: 20 },
  titleText: { color: '#FFF', fontSize: 24, fontWeight: '900', textAlign: 'center' },
  authorText: { color: '#6C63FF', fontSize: 16, marginTop: 4, fontWeight: '600' },
  statsRow: { flexDirection: 'row', justifyContent: 'center', gap: 10, marginBottom: 25 },
  statChip: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.05)', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, gap: 6, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  statChipText: { color: '#FFF', fontSize: 12, fontWeight: '700' },
  downloadCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#0A0A0A', padding: 16, borderRadius: 20, marginBottom: 30, borderWidth: 1, borderColor: '#1A1A1A' },
  downloadCardActive: { borderColor: 'rgba(52, 199, 89, 0.3)' },
  downloadIconBox: { width: 40, height: 40, backgroundColor: '#111', borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  downloadTextBox: { flex: 1 },
  downloadTitle: { color: '#FFF', fontSize: 15, fontWeight: '600' },
  downloadSub: { color: '#666', fontSize: 11, marginTop: 2 },
  section: { marginBottom: 32 },
  sectionTitle: { color: '#FFF', fontSize: 18, fontWeight: '800', marginBottom: 12 },
  descriptionText: { color: 'rgba(255,255,255,0.6)', fontSize: 15, lineHeight: 24 },
  readMoreBtn: { marginTop: 10 },
  readMoreText: { color: '#6C63FF', fontWeight: '800' },
  actionBar: { position: 'absolute', left: 20, right: 20, height: 72, borderRadius: 24, overflow: 'hidden' },
  barBlur: { flex: 1, padding: 8 },
  primaryBtn: { flex: 1, backgroundColor: '#6C63FF', borderRadius: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 24, paddingRight: 8 },
  primaryBtnText: { color: '#FFF', fontSize: 17, fontWeight: '800' },
  btnIconCircle: { width: 44, height: 44, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
});

export default BookDetail;