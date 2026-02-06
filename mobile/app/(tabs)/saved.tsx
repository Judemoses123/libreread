import React, { useEffect, useState, useCallback } from "react";
import {
    StyleSheet,
    Platform,
    View,
    StatusBar,
    Text,
    FlatList,
    Pressable,
    Image,
    Alert,
    ActivityIndicator,
    Dimensions,
} from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import Header from "@/components/Header";
import LoginModal from "@/components/LoginModal";
import { useSelector } from "react-redux";
import { api, gutendex } from "@/services/api";
import { StorageService } from "@/services/StorageService";
import { router } from "expo-router";

const { width } = Dimensions.get("window");
const COLUMN_WIDTH = (width - 48) / 2;

/* -------------------- Book Card Component -------------------- */

const BookCard = ({ book, onRemove }: { book: any; onRemove: (id: number) => void }) => {
    const { metadata, progressData, isDownloaded } = book;

    const title = metadata?.title || "Unknown Title";
    const coverUri = metadata?.formats?.["image/jpeg"];
    const tag = metadata?.subjects?.[0]?.split("--")[0]?.split(",")[0] || "Classic";
    const progress = progressData?.progress || 0;

    return (
        <Pressable
            onPress={() => router.push(`/(stack)/BookDetail/${metadata.id}`)}
            style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
        >
            <View style={styles.imageContainer}>
                {coverUri ? (
                    <Image source={{ uri: coverUri }} style={styles.coverImage} />
                ) : (
                    <View style={[styles.coverImage, { justifyContent: 'center', alignItems: 'center' }]}>
                        <Ionicons name="book-outline" size={40} color="#333" />
                    </View>
                )}

                <View style={styles.tagBadge}>
                    <Text style={styles.tagText} numberOfLines={1}>{tag}</Text>
                </View>

                {isDownloaded && (
                    <View style={styles.offlineBadge}>
                        <Ionicons name="cloud-offline" size={10} color="#34C759" />
                    </View>
                )}

                <Pressable
                    onPress={() => onRemove(metadata.id)}
                    style={styles.heartBadge}
                >
                    <Ionicons name="heart" size={16} color="#FF2D55" />
                </Pressable>
            </View>

            <View style={styles.cardContent}>
                <Text style={styles.listTitle} numberOfLines={1}>{title}</Text>

                <Text style={styles.chapterText} numberOfLines={1}>
                    {progress > 0
                        ? (progressData.last_chapter || progressData.lastChapter || "In Progress")
                        : "Not started"}
                </Text>

                <View style={styles.progressContainer}>
                    <View style={styles.progressBarBackground}>
                        <View style={[styles.progressBarFill, { width: `${progress}%` }]} />
                    </View>
                    <Text style={styles.progressPercentage}>{Math.round(progress)}%</Text>
                </View>
            </View>
        </Pressable>
    );
};

/* -------------------- Main Screen -------------------- */

const Saved = () => {
    const isLoggedIn = useSelector((state: any) => state.auth.isAuthenticated);
    const [loginOpen, setLoginOpen] = useState(false);
    const [books, setBooks] = useState<any[]>([]);
    const [stats, setStats] = useState({ activeBooks: 0, totalSaved: 0 });
    const [loading, setLoading] = useState(true);
    const [isSyncing, setIsSyncing] = useState(false);

    const fetchSavedData = useCallback(async () => {
        try {
            // 1. DATABASE FIRST: Load what we have locally immediately
            const localBooks = await StorageService.getAllOfflineBooks();
            const localIds = new Set(localBooks.map(b => String(b.id)));

            let cloudBooks = [];
            let currentStats = {
                activeBooks: localBooks.filter(b => (b.progress || 0) > 0).length,
                totalSaved: localBooks.length
            };

            // Initial render with local data to keep it snappy
            setStats(currentStats);

            // 2. CLOUD SYNC: Only if logged in
            if (isLoggedIn) {
                setIsSyncing(true);
                try {
                    const [savedRes, statsRes] = await Promise.all([
                        api.get("/books"),
                        api.get("/books/stats")
                    ]);
                    cloudBooks = savedRes.data.savedBooks || [];
                    currentStats = statsRes.data;
                } catch (apiErr) {
                    console.log("Cloud sync failed - using local data.");
                } finally {
                    setIsSyncing(false);
                }
            }

            // 3. MERGE LOGIC
            const allGutenIds = Array.from(new Set([
                ...cloudBooks.map(b => String(b.gutenId)),
                ...localIds
            ]));

            const mergedResults = await Promise.all(allGutenIds.map(async (id) => {
                const localEntry = localBooks.find(lb => String(lb.id) === id);
                const cloudEntry = cloudBooks.find(cb => String(cb.gutenId) === id);

                let metadata = null;

                // Priority 1: Use metadata cached in SQLite
                if (localEntry?.metadata) {
                    try { metadata = JSON.parse(localEntry.metadata); } catch (e) { metadata = null; }
                }

                // Priority 2: Fetch from Gutendex if metadata is missing (only if online)
                if (!metadata) {
                    try {
                        const res = await gutendex.get(`/books/${id}`);
                        metadata = res.data;
                    } catch (e) {
                        metadata = {
                            id: parseInt(id),
                            title: localEntry?.title || "Offline Book",
                            formats: {}
                        };
                    }
                }

                return {
                    metadata,
                    progressData: cloudEntry || localEntry || { progress: 0 },
                    isDownloaded: localIds.has(id)
                };
            }));

            setStats(currentStats);
            setBooks(mergedResults);

            // 4. CONDITIONAL AUTH WALL
            // Only force login if they have NO local books and are NOT logged in
            if (!isLoggedIn && mergedResults.length === 0) {
                setLoginOpen(true);
            } else {
                setLoginOpen(false);
            }

        } catch (err) {
            console.error("Library load failed:", err);
        } finally {
            setLoading(false);
        }
    }, [isLoggedIn]);

    useEffect(() => {
        fetchSavedData();
    }, [fetchSavedData]);

    const removeFromSaved = async (gutenId: number) => {
        const previousBooks = [...books];
        const previousStats = { ...stats };

        // Optimistic UI Update
        setBooks(prev => prev.filter(b => b.metadata.id !== gutenId));
        setStats(prev => ({ ...prev, totalSaved: Math.max(0, prev.totalSaved - 1) }));

        try {
            if (isLoggedIn) {
                await api.delete(`/books/${gutenId}`);
            }
            await StorageService.deleteOfflineBook(String(gutenId));
        } catch (err) {
            Alert.alert("Error", "Could not remove book. Check your connection.");
            setBooks(previousBooks);
            setStats(previousStats);
        }
    };

    const renderHeader = () => (
        <View>
            <View style={styles.statsBar}>
                <View style={styles.statItem}>
                    <Text style={styles.statValue}>{stats.totalSaved}</Text>
                    <Text style={styles.statLabel}>Total</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statItem}>
                    <Text style={styles.statValue}>{stats.activeBooks}</Text>
                    <Text style={styles.statLabel}>Active</Text>
                </View>
            </View>
            {!isLoggedIn && (
                <View style={styles.offlineNotice}>
                    <Ionicons name="cloud-offline" size={12} color="#666" />
                    <Text style={styles.offlineNoticeText}>Login to sync with cloud</Text>
                </View>
            )}
        </View>
    );

    const renderEmpty = () => (
        <View style={styles.emptyContainer}>
            <View style={styles.emptyIconCircle}>
                <MaterialCommunityIcons name="bookshelf" size={40} color="#333" />
            </View>
            <Text style={styles.emptyTitle}>Empty Bookshelf</Text>
            <Text style={styles.emptySubtitle}>Your collection is waiting. Start exploring to fill it up!</Text>
            <Pressable style={styles.exploreBtn} onPress={() => router.push("/(tabs)/explore")}>
                <Text style={styles.exploreBtnText}>Find My First Book</Text>
            </Pressable>
        </View>
    );

    return (
        <View style={styles.container}>
            <Header location="Library" showBack={false} />
            <StatusBar barStyle="light-content" />

            {loading ? (
                <View style={styles.center}>
                    <ActivityIndicator size="large" color="#6C63FF" />
                </View>
            ) : (
                <>
                    <FlatList
                        data={books}
                        numColumns={2}
                        keyExtractor={(item) => item.metadata.id.toString()}
                        ListHeaderComponent={books.length > 0 ? renderHeader : null}
                        contentContainerStyle={styles.listContainer}
                        columnWrapperStyle={styles.columnWrapper}
                        ListEmptyComponent={renderEmpty}
                        onRefresh={fetchSavedData}
                        refreshing={isSyncing}
                        renderItem={({ item }) => (
                            <BookCard book={item} onRemove={removeFromSaved} />
                        )}
                    />

                    <LoginModal
                        visible={loginOpen}
                        onClose={() => setLoginOpen(false)}
                    />
                </>
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: "#050505", paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0 },
    center: { flex: 1, justifyContent: "center", alignItems: "center" },
    listContainer: { paddingHorizontal: 16, paddingBottom: 100, paddingTop: 16 },
    columnWrapper: { justifyContent: "space-between" },
    statsBar: {
        flexDirection: 'row',
        backgroundColor: '#0F0F0F',
        borderRadius: 24,
        padding: 20,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: '#1A1A1A'
    },
    offlineNotice: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        marginBottom: 24
    },
    offlineNoticeText: { color: '#666', fontSize: 11, fontWeight: '600' },
    statItem: { flex: 1, alignItems: 'center' },
    statValue: { color: '#FFF', fontSize: 22, fontWeight: '800' },
    statLabel: { color: '#666', fontSize: 10, fontWeight: '700', textTransform: 'uppercase', marginTop: 4 },
    statDivider: { width: 1, height: 30, backgroundColor: '#222' },
    card: { width: COLUMN_WIDTH, backgroundColor: "#0F0F0F", borderRadius: 24, marginBottom: 20, borderWidth: 1, borderColor: "#1A1A1A", overflow: 'hidden' },
    cardPressed: { opacity: 0.9, transform: [{ scale: 0.98 }] },
    imageContainer: { width: "100%", aspectRatio: 0.7, backgroundColor: "#1A1A1A" },
    coverImage: { width: "100%", height: "100%" },
    tagBadge: { position: 'absolute', bottom: 8, left: 8, backgroundColor: 'rgba(0,0,0,0.7)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
    tagText: { color: '#6C63FF', fontSize: 9, fontWeight: '800' },
    offlineBadge: { position: 'absolute', bottom: 8, right: 8, backgroundColor: 'rgba(0,0,0,0.7)', padding: 4, borderRadius: 6 },
    heartBadge: { position: "absolute", top: 8, right: 8, backgroundColor: "rgba(0,0,0,0.5)", padding: 6, borderRadius: 10 },
    cardContent: { padding: 12 },
    listTitle: { color: "#FFF", fontSize: 14, fontWeight: "700" },
    chapterText: { color: "#555", fontSize: 11, marginTop: 4 },
    progressContainer: { flexDirection: 'row', alignItems: 'center', marginTop: 12, gap: 8 },
    progressBarBackground: { flex: 1, height: 4, backgroundColor: '#1A1A1A', borderRadius: 2 },
    progressBarFill: { height: '100%', backgroundColor: '#6C63FF', borderRadius: 2 },
    progressPercentage: { color: '#444', fontSize: 10, fontWeight: '800' },
    emptyContainer: { flex: 1, alignItems: "center", justifyContent: "center", marginTop: 80, paddingHorizontal: 40 },
    emptyIconCircle: { width: 80, height: 80, borderRadius: 40, backgroundColor: "#0F0F0F", alignItems: "center", justifyContent: "center", marginBottom: 20, borderWidth: 1, borderColor: '#1A1A1A' },
    emptyTitle: { color: "#FFF", fontSize: 20, fontWeight: "800" },
    emptySubtitle: { color: "#555", fontSize: 14, textAlign: "center", marginTop: 8, marginBottom: 30 },
    exploreBtn: { backgroundColor: "#6C63FF", paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12 },
    exploreBtnText: { color: "#FFF", fontWeight: "700" }
});

export default Saved;