import React, { useEffect, useState, useCallback } from "react";
import {
    View, Text, StyleSheet, FlatList, Pressable, Image,
    ActivityIndicator, RefreshControl, Platform, StatusBar
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSelector } from "react-redux";
import { api } from "@/services/api";
import { StorageService } from "@/services/StorageService";
import Header from "@/components/Header";
import CreatePostModal from "@/components/CreatePostModal";
import { router } from "expo-router";

const Community = () => {
    const [posts, setPosts] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [isOffline, setIsOffline] = useState(false);
    const [showCreate, setShowCreate] = useState(false);

    const user = useSelector((state: any) => state.auth?.user);

    const syncFeed = useCallback(async (isRefresh = false) => {
        if (isRefresh) setRefreshing(true);

        if (!isRefresh && posts.length === 0) {
            const cached = await StorageService.getCache<any[]>("community_feed");
            if (cached) {
                setPosts(cached);
                setLoading(false);
            }
        }

        try {
            const res = await api.get("/posts");
            const freshPosts = (res.data?.posts || []).map((p: any) => ({
                ...p,
                likesCount: p.likesCount ?? p.likes?.length ?? 0
            }));
            setPosts(freshPosts);
            setIsOffline(false);
            await StorageService.setCache("community_feed", freshPosts);
        } catch (err) {
            setIsOffline(true);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [posts.length]);

    const handleToggleLike = async (postId: string) => {
        const originalPosts = [...posts];

        const updatedPosts = posts.map(p => {
            if (p._id !== postId) return p;

            const newLiked = !p.isLiked;
            const currentCount = Number(p.likesCount) || 0;

            return {
                ...p,
                isLiked: newLiked,
                likesCount: newLiked ? currentCount + 1 : Math.max(0, currentCount - 1)
            };
        });

        setPosts(updatedPosts);
        StorageService.setCache("community_feed", updatedPosts);

        try {
            const res = await api.post(`/posts/${postId}/like`);

            setPosts(prev => prev.map(p =>
                p._id === postId ? {
                    ...p,
                    likesCount: res.data.likesCount,
                    isLiked: res.data.isLiked
                } : p
            ));
        } catch (e) {
            setPosts(originalPosts);
            alert("Connection lost. Could not update like.");
        }
    };

    useEffect(() => {
        syncFeed();
    }, [syncFeed]);

    const renderPost = ({ item }: { item: any }) => (
        <Pressable
            style={styles.card}
            onPress={() => router.push(`/(stack)/Discussion/${item._id}`)}
        >
            <View style={styles.cardHeader}>
                <Image
                    source={{ uri: item.user?.avatar || `https://ui-avatars.com/api/?name=${item.user?.name || 'User'}&background=6C63FF&color=fff` }}
                    style={styles.avatar}
                />
                <View style={styles.headerText}>
                    <Text style={styles.username}>{item.user?.name || "Bibliophile"}</Text>
                    <Text style={styles.timestamp}>
                        {item.createdAt ? new Date(item.createdAt).toLocaleDateString() : 'Recently'}
                    </Text>
                </View>
                <Pressable hitSlop={12}>
                    <Ionicons name="ellipsis-horizontal" size={18} color="#444" />
                </Pressable>
            </View>

            <Text style={styles.postContent}>{item.content}</Text>

            {item.highlight && (
                <View style={styles.highlightSection}>
                    <View style={styles.quoteAccent} />
                    <Text style={styles.highlightText}>"{item.highlight}"</Text>
                </View>
            )}

            <View style={styles.actionRow}>
                <Pressable onPress={() => handleToggleLike(item._id)} style={styles.statItem}>
                    <Ionicons name={item.isLiked ? "heart" : "heart-outline"} size={20} color="#FF2D55" />
                    <Text style={styles.statText}>{item.likesCount || 0}</Text>
                </Pressable>
                <View style={styles.statItem}>
                    <Ionicons name="chatbubble-outline" size={18} color="#6C63FF" />
                    <Text style={styles.statText}>{item.commentsCount || 0}</Text>
                </View>
                <View style={{ flex: 1 }} />
                <Pressable hitSlop={10}>
                    <Ionicons name="share-outline" size={18} color="#555" />
                </Pressable>
            </View>
        </Pressable>
    );

    return (
        <View style={styles.container}>
            <Header location="Community" />

            {isOffline && (
                <View style={styles.offlineWarning}>
                    <Ionicons name="cloud-offline" size={12} color="#888" />
                    <Text style={styles.offlineWarningText}>Viewing cached content while offline</Text>
                </View>
            )}

            <FlatList
                data={posts}
                keyExtractor={(item) => item._id || Math.random().toString()}
                renderItem={renderPost}
                contentContainerStyle={styles.listPadding}
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={() => syncFeed(true)}
                        tintColor="#6C63FF"
                    />
                }
                ListHeaderComponent={
                    <Pressable style={styles.createTrigger} onPress={() => setShowCreate(true)}>
                        <Image
                            source={{ uri: user?.avatar || `https://ui-avatars.com/api/?name=${user?.name || 'Me'}&background=6C63FF&color=fff` }}
                            style={styles.miniAvatar}
                        />
                        <Text style={styles.triggerPlaceholder}>Share a thought or a quote...</Text>
                        <Ionicons name="add-circle" size={24} color="#6C63FF" />
                    </Pressable>
                }
                ListEmptyComponent={
                    loading ? (
                        <ActivityIndicator color="#6C63FF" style={{ marginTop: 60 }} />
                    ) : (
                        <View style={styles.emptyState}>
                            <Ionicons name="planet-outline" size={48} color="#222" />
                            <Text style={styles.emptyStateText}>No posts yet.</Text>
                        </View>
                    )
                }
            />

            <CreatePostModal
                visible={showCreate}
                onClose={() => {
                    setShowCreate(false);
                    syncFeed(true);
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
        paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0
    },
    listPadding: { paddingBottom: 100 },

    offlineWarning: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#111',
        paddingVertical: 8,
        gap: 8,
        borderBottomWidth: 1,
        borderBottomColor: '#1A1A1A'
    },
    offlineWarningText: { color: '#888', fontSize: 11, fontWeight: '600' },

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
        shadowOpacity: 0.1,
        shadowRadius: 10,
        elevation: 2
    },
    miniAvatar: { width: 34, height: 34, borderRadius: 17 },
    triggerPlaceholder: { flex: 1, marginLeft: 12, color: "#555", fontSize: 14, fontWeight: '500' },

    card: {
        backgroundColor: "#121212",
        marginHorizontal: 16,
        marginBottom: 16,
        padding: 18,
        borderRadius: 24,
        borderWidth: 1,
        borderColor: "#1A1A1A"
    },
    cardHeader: { flexDirection: "row", alignItems: "center", marginBottom: 14 },
    avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#222' },
    headerText: { flex: 1, marginLeft: 12 },
    username: { color: "white", fontWeight: "700", fontSize: 16 },
    timestamp: { color: "#444", fontSize: 12, marginTop: 2 },

    postContent: { color: "#E0E0E0", fontSize: 15, lineHeight: 24, letterSpacing: 0.3 },

    highlightSection: {
        flexDirection: 'row',
        backgroundColor: "#0A0A0A",
        padding: 16,
        borderRadius: 16,
        marginTop: 16,
        borderWidth: 1,
        borderColor: '#1A1A1A'
    },
    quoteAccent: { width: 4, backgroundColor: '#6C63FF', borderRadius: 2, marginRight: 14 },
    highlightText: { flex: 1, color: "#AAA", fontStyle: "italic", fontSize: 14, lineHeight: 22 },

    actionRow: {
        flexDirection: "row",
        marginTop: 20,
        paddingTop: 16,
        borderTopWidth: 1,
        borderTopColor: "#1E1E1E",
        alignItems: 'center'
    },
    statItem: { flexDirection: "row", alignItems: "center", marginRight: 28 },
    statText: { color: "#666", marginLeft: 8, fontSize: 14, fontWeight: "600" },

    emptyState: { alignItems: 'center', marginTop: 100 },
    emptyStateText: { color: '#444', marginTop: 12, fontSize: 16, fontWeight: '600' }
});
