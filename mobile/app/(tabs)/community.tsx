import React, { useEffect, useState, useCallback } from "react";
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    Pressable,
    Image,
    ActivityIndicator,
    RefreshControl,
    Platform,
    StatusBar
} from "react-native";
import { FontAwesome, Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useSelector } from "react-redux";

import Header from "@/components/Header";
import CreatePostModal from "@/components/CreatePostModal";
import { api } from "@/services/api";

type Post = {
    _id: string;
    user: {
        name: string;
        avatar?: string;
    };
    content: string; // Synced with Backend
    highlight?: string; // Synced with Backend (String)
    book?: {
        gutenId: number;
        title: string;
        cover?: string;
    };
    likesCount: number; // Synced with Backend (Flattened)
    commentsCount: number; // Synced with Backend (Flattened)
    createdAt: string;
};

/* -------------------- Post Component -------------------- */

const PostCard = ({ post }: { post: Post }) => {
    const getTimeAgo = (date: string) => {
        const seconds = Math.floor((new Date().getTime() - new Date(date).getTime()) / 1000);
        let interval = seconds / 31536000;

        if (interval > 1) return Math.floor(interval) + "y ago";
        interval = seconds / 2592000;
        if (interval > 1) return Math.floor(interval) + "mo ago";
        interval = seconds / 86400;
        if (interval > 1) return Math.floor(interval) + "d ago";
        interval = seconds / 3600;
        if (interval > 1) return Math.floor(interval) + "h ago";
        interval = seconds / 60;
        if (interval > 1) return Math.floor(interval) + "m ago";
        return "Just now";
    };

    return (
        <View style={styles.card}>
            <View style={styles.cardHeader}>
                <Image
                    source={{
                        uri: post.user?.avatar || `https://ui-avatars.com/api/?name=${post.user?.name || 'User'}&background=6C63FF&color=fff`,
                    }}
                    style={styles.avatar}
                />
                <View style={styles.headerInfo}>
                    <Text style={styles.username}>{post.user?.name || "Bibliophile"}</Text>
                    <Text style={styles.timestamp}>{getTimeAgo(post.createdAt)}</Text>
                </View>
                <Pressable style={styles.moreOptions} hitSlop={10}>
                    <Ionicons name="ellipsis-horizontal" size={18} color="#444" />
                </Pressable>
            </View>

            <Text style={styles.content}>{post.content}</Text>

            {post.highlight && (
                <View style={styles.highlightWrapper}>
                    <View style={styles.quoteBar} />
                    <View style={styles.highlightContent}>
                        <FontAwesome name="quote-left" size={14} color="#FFD166" style={{ marginBottom: 4 }} />
                        <Text style={styles.highlightText}>{post.highlight}</Text>
                    </View>
                </View>
            )}

            {post.book && (
                <Pressable
                    style={styles.bookReference}
                    onPress={() => router.push(`/(stack)/BookDetail/${post.book?.gutenId}`)}
                >
                    {post.book.cover ? (
                        <Image source={{ uri: post.book.cover }} style={styles.miniCover} />
                    ) : (
                        <View style={[styles.miniCover, { backgroundColor: '#222', justifyContent: 'center', alignItems: 'center' }]}>
                            <Ionicons name="book" size={16} color="#444" />
                        </View>
                    )}
                    <View style={styles.bookMeta}>
                        <Text style={styles.bookRefLabel}>Discussing</Text>
                        <Text style={styles.bookRefTitle} numberOfLines={1}>{post.book.title}</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={16} color="#444" />
                </Pressable>
            )}

            <View style={styles.divider} />

            <View style={styles.actions}>
                <Pressable style={styles.interactionBtn}>
                    <Ionicons name="heart-outline" size={22} color="#FF2D55" />
                    <Text style={styles.interactionText}>{post.likesCount || 0}</Text>
                </Pressable>

                <Pressable style={styles.interactionBtn}>
                    <Ionicons name="chatbubble-outline" size={20} color="#6C63FF" />
                    <Text style={styles.interactionText}>{post.commentsCount || 0}</Text>
                </Pressable>

                <View style={{ flex: 1 }} />

                <Pressable style={styles.interactionBtn}>
                    <Ionicons name="share-outline" size={20} color="#888" />
                </Pressable>
            </View>
        </View>
    );
};

/* -------------------- Main Screen -------------------- */

const Community = () => {
    const [posts, setPosts] = useState<Post[]>([]);
    const [showCreatePost, setShowCreatePost] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const user = useSelector((state: any) => state.auth?.user);

    const fetchFeed = useCallback(async (isRefresh = false) => {
        try {
            if (isRefresh) setRefreshing(true);
            const res = await api.get("/posts");
            setPosts(res.data?.posts || []);
        } catch (err) {
            console.error("Community Feed Error:", err);
        } finally {
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        fetchFeed();
    }, [fetchFeed]);

    return (
        <View style={styles.container}>
            <Header location="Community" />

            <FlatList
                data={posts}
                keyExtractor={(item) => item._id}
                renderItem={({ item }) => <PostCard post={item} />}
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={() => fetchFeed(true)}
                        tintColor="#6C63FF"
                        colors={["#6C63FF"]} // Android
                    />
                }
                ListHeaderComponent={
                    <Pressable
                        style={styles.createTrigger}
                        onPress={() => setShowCreatePost(true)}
                    >
                        <Image
                            source={{ uri: user?.avatar || `https://ui-avatars.com/api/?name=${user?.name || 'Me'}&background=6C63FF&color=fff` }}
                            style={styles.miniAvatar}
                        />
                        <View style={styles.triggerInput}>
                            <Text style={styles.triggerText}>Share a thought or a quote...</Text>
                        </View>
                        <Ionicons name="add-circle" size={24} color="#6C63FF" style={{ marginLeft: 12 }} />
                    </Pressable>
                }
                ListEmptyComponent={
                    !refreshing ? (
                        <View style={styles.emptyContainer}>
                            <Ionicons name="book-outline" size={48} color="#1A1A1A" />
                            <Text style={styles.emptyText}>No posts yet.</Text>
                            <Text style={styles.emptySubText}>Be the first to share an insight!</Text>
                        </View>
                    ) : (
                        <ActivityIndicator style={{ marginTop: 40 }} color="#6C63FF" />
                    )
                }
            />

            <CreatePostModal
                visible={showCreatePost}
                onClose={() => {
                    setShowCreatePost(false);
                    fetchFeed(); // Refresh feed after closing modal
                }}
            />
        </View>
    );
};

export default Community;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#050505",
        paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
    },
    listContent: { paddingBottom: 100 },

    /* Create Post Trigger */
    createTrigger: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#121212",
        margin: 16,
        padding: 14,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: "#1E1E1E",
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 5,
        elevation: 3,
    },
    miniAvatar: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#222' },
    triggerInput: { flex: 1, marginLeft: 12 },
    triggerText: { color: "#555", fontSize: 14, fontWeight: "500" },

    /* Card Styling */
    card: {
        backgroundColor: "#121212",
        marginHorizontal: 16,
        marginBottom: 16,
        borderRadius: 24,
        padding: 18,
        borderWidth: 1,
        borderColor: "#1E1E1E",
    },
    cardHeader: { flexDirection: "row", alignItems: "center", marginBottom: 14 },
    headerInfo: { flex: 1, marginLeft: 12 },
    avatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: "#1A1A1A" },
    username: { color: "white", fontWeight: "700", fontSize: 16 },
    timestamp: { color: "#444", fontSize: 12, marginTop: 2 },
    moreOptions: { padding: 4 },

    content: { color: "#E0E0E0", fontSize: 15, lineHeight: 24, letterSpacing: 0.2 },

    /* Highlight Section */
    highlightWrapper: {
        flexDirection: "row",
        backgroundColor: "#0A0A0A",
        borderRadius: 16,
        marginTop: 14,
        overflow: "hidden",
        borderWidth: 1,
        borderColor: '#1A1A1A'
    },
    quoteBar: { width: 4, backgroundColor: "#FFD166" },
    highlightContent: { padding: 14, flex: 1 },
    highlightText: { color: "#BBB", fontSize: 14, fontStyle: "italic", lineHeight: 22 },

    /* Book Reference */
    bookReference: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#181818",
        padding: 10,
        borderRadius: 14,
        marginTop: 14,
        borderWidth: 1,
        borderColor: "#222",
    },
    miniCover: { width: 36, height: 54, borderRadius: 6 },
    bookMeta: { flex: 1, marginLeft: 12 },
    bookRefLabel: { color: "#666", fontSize: 9, fontWeight: "800", textTransform: "uppercase", letterSpacing: 1 },
    bookRefTitle: { color: "#6C63FF", fontWeight: "700", fontSize: 14, marginTop: 2 },

    divider: { height: 1, backgroundColor: "#1E1E1E", marginTop: 18 },

    /* Interactions */
    actions: { flexDirection: "row", marginTop: 14, alignItems: "center" },
    interactionBtn: { flexDirection: "row", alignItems: "center", marginRight: 28, paddingVertical: 4 },
    interactionText: { color: "#666", marginLeft: 8, fontSize: 14, fontWeight: "600" },

    /* Empty State */
    emptyContainer: { alignItems: "center", marginTop: 80, paddingHorizontal: 40 },
    emptyText: { color: "white", marginTop: 16, fontSize: 18, fontWeight: "700" },
    emptySubText: { color: "#444", marginTop: 8, fontSize: 14, textAlign: 'center' },
});