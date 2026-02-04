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
import { router } from "expo-router";

const { width } = Dimensions.get("window");
const COLUMN_WIDTH = (width - 48) / 2;

/* -------------------- Pair Book Data Component -------------------- */

const BookCard = ({ book, onRemove }: { book: any; onRemove: (id: number) => void }) => {
    // gutendexData contains the cover/authors, dbData contains progress/lastChapter
    const { gutendexData, dbData } = book;
    const tag = gutendexData.subjects?.[0]?.split("--")[0]?.split(",")[0] || "Classic";
    const progress = dbData?.progress || 0;

    return (
        <Pressable
            onPress={() => router.push(`/(stack)/BookDetail/${gutendexData.id}`)}
            style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
        >
            <View style={styles.imageContainer}>
                <Image
                    source={{ uri: gutendexData.formats["image/jpeg"] }}
                    style={styles.coverImage}
                />
                <View style={styles.tagBadge}>
                    <Text style={styles.tagText} numberOfLines={1}>{tag}</Text>
                </View>
                <Pressable
                    onPress={() => onRemove(gutendexData.id)}
                    style={styles.heartBadge}
                >
                    <Ionicons name="heart" size={16} color="#FF2D55" />
                </Pressable>
            </View>

            <View style={styles.cardContent}>
                <Text style={styles.listTitle} numberOfLines={1}>
                    {gutendexData.title}
                </Text>

                {/* Show last chapter if they've started reading */}
                {progress > 0 && (
                    <Text style={styles.chapterText} numberOfLines={1}>
                        {dbData.lastChapter || "Reading"}
                    </Text>
                )}

                <View style={styles.progressContainer}>
                    <View style={styles.progressBarBackground}>
                        <View style={[styles.progressBarFill, { width: `${progress}%` }]} />
                    </View>
                    <Text style={styles.progressPercentage}>{progress}%</Text>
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
    const [loading, setLoading] = useState(false);

    const fetchSavedData = useCallback(async () => {
        if (!isLoggedIn) return;
        setLoading(true);
        try {
            // 1. Fetch saved books from your backend
            const savedRes = await api.get("/books");
            const dbSavedBooks = savedRes.data.savedBooks || [];

            // 2. Fetch stats from your backend
            const statsRes = await api.get("/books/stats"); // Assuming this route exists based on your controller
            setStats(statsRes.data);

            if (dbSavedBooks.length === 0) {
                setBooks([]);
                return;
            }

            // 3. Fetch Gutenberg metadata for each saved book
            const requests = dbSavedBooks.map((b: any) => gutendex.get(`/books/${b.gutenId}`));
            const results = await Promise.all(requests);

            // 4. Merge the two datasets
            const mergedBooks = results.map((r, index) => ({
                gutendexData: r.data,
                dbData: dbSavedBooks[index]
            }));

            setBooks(mergedBooks);
        } catch (err) {
            console.error("Failed to load library:", err);
        } finally {
            setLoading(false);
        }
    }, [isLoggedIn]);

    useEffect(() => {
        if (!isLoggedIn) {
            setLoginOpen(true);
        } else {
            fetchSavedData();
        }
    }, [isLoggedIn, fetchSavedData]);

    const removeFromSaved = async (gutenId: number) => {
        const previousBooks = [...books];
        setBooks(prev => prev.filter(b => b.gutendexData.id !== gutenId));
        try {
            await api.delete(`/books/${gutenId}`);
            // Refresh stats after deletion
            const statsRes = await api.get("/books/stats");
            setStats(statsRes.data);
        } catch (err) {
            setBooks(previousBooks);
            Alert.alert("Error", "Could not remove.");
        }
    };

    const renderHeader = () => (
        <View style={styles.statsBar}>
            <View style={styles.statItem}>
                <Text style={styles.statValue}>{stats.totalSaved || books.length}</Text>
                <Text style={styles.statLabel}>Library</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
                <Text style={styles.statValue}>{stats.activeBooks || 0}</Text>
                <Text style={styles.statLabel}>Reading</Text>
            </View>
        </View>
    );

    const renderEmpty = () => (

        <View style={styles.emptyContainer}>

            <View style={styles.emptyIconCircle}>

                <MaterialCommunityIcons name="bookshelf" size={40} color="#333" />

            </View>

            <Text style={styles.emptyTitle}>Empty Bookshelf</Text>

            <Text style={styles.emptySubtitle}>

                Your collection is waiting for its first classic. Start exploring to fill it up!

            </Text>

            <Pressable

                style={styles.exploreBtn}

                onPress={() => router.push("/")}

            >

                <Text style={styles.exploreBtnText}>Find My First Book</Text>

            </Pressable>

        </View>

    );

    return (
        <View style={styles.container}>
            <Header location="Library" showBack={false} />

            {!isLoggedIn ? (
                <LoginModal visible={loginOpen} onClose={() => setLoginOpen(false)} />
            ) : loading ? (
                <View style={styles.center}>
                    <ActivityIndicator size="large" color="#6C63FF" />
                    <Text style={styles.loadingSubtext}>Restoring your progress...</Text>
                </View>
            ) : (
                <FlatList
                    data={books}
                    numColumns={2}
                    keyExtractor={(item) => item.gutendexData.id.toString()}
                    ListHeaderComponent={books.length > 0 ? renderHeader : null}
                    contentContainerStyle={styles.listContainer}
                    columnWrapperStyle={styles.columnWrapper}
                    ListEmptyComponent={renderEmpty} // defined as per your original code
                    renderItem={({ item }) => (
                        <BookCard book={item} onRemove={removeFromSaved} />
                    )}
                />
            )}
        </View>
    );
};

export default Saved;

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: "#050505", paddingTop: Platform.OS === "android" ? StatusBar.currentHeight : 0 },
    listContainer: { paddingHorizontal: 16, paddingBottom: 100, paddingTop: 16 },
    columnWrapper: { justifyContent: "space-between" },
    center: { flex: 1, justifyContent: "center", alignItems: "center" },
    statsBar: { flexDirection: 'row', backgroundColor: '#0F0F0F', borderRadius: 20, padding: 20, marginBottom: 24, alignItems: 'center', borderWidth: 1, borderColor: '#1A1A1A' },
    statItem: { flex: 1, alignItems: 'center' },
    statValue: { color: '#FFF', fontSize: 20, fontWeight: '800' },
    statLabel: { color: '#666', fontSize: 12, marginTop: 4, textTransform: 'uppercase', letterSpacing: 1 },
    statDivider: { width: 1, height: 30, backgroundColor: '#222' },
    card: { width: COLUMN_WIDTH, backgroundColor: "#0F0F0F", borderRadius: 20, marginBottom: 20, overflow: "hidden", borderWidth: 1, borderColor: "#1A1A1A" },
    cardPressed: { transform: [{ scale: 0.97 }] },
    imageContainer: { width: "100%", aspectRatio: 0.75, backgroundColor: "#1A1A1A" },
    coverImage: { width: "100%", height: "100%", resizeMode: "cover" },
    tagBadge: { position: 'absolute', bottom: 8, left: 8, backgroundColor: 'rgba(0,0,0,0.8)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
    tagText: { color: '#6C63FF', fontSize: 9, fontWeight: '800', textTransform: 'uppercase' },
    heartBadge: { position: "absolute", top: 8, right: 8, backgroundColor: "rgba(0,0,0,0.5)", padding: 6, borderRadius: 10 },
    cardContent: { padding: 12 },
    listTitle: { color: "#FFFFFF", fontSize: 13, fontWeight: "700" },
    chapterText: { color: "#666", fontSize: 11, marginTop: 4, fontWeight: "500" },
    progressContainer: { flexDirection: 'row', alignItems: 'center', marginTop: 10, gap: 8 },
    progressBarBackground: { flex: 1, height: 4, backgroundColor: '#1A1A1A', borderRadius: 2, overflow: 'hidden' },
    progressBarFill: { height: '100%', backgroundColor: '#6C63FF', borderRadius: 2 },
    progressPercentage: { color: '#444', fontSize: 10, fontWeight: '700' },
    loadingSubtext: { color: "#444", marginTop: 16, fontSize: 14 },
    emptyContainer: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        marginTop: 60,
        paddingHorizontal: 40,
    },
    emptyIconCircle: {
        width: 90,
        height: 90,
        borderRadius: 45,
        backgroundColor: "#0F0F0F",
        alignItems: "center",
        justifyContent: "center",
        marginBottom: 24,
        borderWidth: 1,
        borderColor: '#1A1A1A'
    },
    emptyTitle: {
        color: "#FFF",
        fontSize: 22,
        fontWeight: "800",
        marginBottom: 8,
    },
    emptySubtitle: {
        color: "#555",
        fontSize: 14,
        textAlign: "center",
        lineHeight: 22,
        marginBottom: 32,
    },
    exploreBtn: {
        backgroundColor: "#6C63FF",
        paddingHorizontal: 32,
        paddingVertical: 14,
        borderRadius: 16,
    },
    exploreBtnText: {
        color: "#FFF",
        fontWeight: "700",
        fontSize: 15,
    },
});