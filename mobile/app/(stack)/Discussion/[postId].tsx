import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
    View, Text, StyleSheet, FlatList, Image, TextInput,
    KeyboardAvoidingView, Platform, Pressable, ActivityIndicator,
    StatusBar, Keyboard, RefreshControl
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { FontAwesome, Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '@/services/api';
import { formatDistanceToNow } from 'date-fns';
import { StorageService } from '@/services/StorageService';

const Discussion = () => {
    const { postId } = useLocalSearchParams();
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const flatListRef = useRef<FlatList>(null);

    const [post, setPost] = useState<any>(null);
    const [comments, setComments] = useState<any[]>([]);
    const [newComment, setNewComment] = useState('');
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    const loadThread = useCallback(async () => {
        try {
            const cachedFeed = await StorageService.getCache<any[]>("community_feed");
            const prefilledPost = cachedFeed?.find(p => p._id === postId);
            if (prefilledPost) setPost(prefilledPost);

            const [postRes, commentRes] = await Promise.all([
                api.get(`/posts/${postId}`),
                api.get(`/posts/${postId}/comments`)
            ]);

            setPost(postRes.data.post);
            setComments(commentRes.data.comments);
        } catch (err) {
            console.warn("Failed to load thread");
        } finally {
            setLoading(false);
        }
    }, [postId]);

    useEffect(() => { loadThread(); }, [loadThread]);

    const handlePostComment = async () => {
        if (!newComment.trim() || submitting) return;
        setSubmitting(true);
        try {
            const res = await api.post(`/posts/${postId}/comments`, { content: newComment });

            setComments(prev => [res.data.comment, ...prev]);
            setPost((prev: any) => ({ ...prev, commentsCount: (prev?.commentsCount || 0) + 1 }));

            setNewComment('');
            Keyboard.dismiss();

            setTimeout(() => {
                flatListRef.current?.scrollToOffset({ offset: 0, animated: true });
            }, 100);
        } catch (err) {
            alert("Could not post comment.");
        } finally {
            setSubmitting(false);
        }
    };

    const handleToggleLike = async () => {
        if (!post) return;
        const wasLiked = post.isLiked;

        setPost({
            ...post,
            isLiked: !wasLiked,
            likesCount: wasLiked ? post.likesCount - 1 : post.likesCount + 1
        });

        try {
            const res = await api.post(`/posts/${postId}/like`);
            const cachedFeed = await StorageService.getCache<any[]>("community_feed");
            if (cachedFeed) {
                const updated = cachedFeed.map(p => p._id === postId ?
                    { ...p, isLiked: res.data.isLiked, likesCount: res.data.likesCount } : p);
                await StorageService.setCache("community_feed", updated);
            }
        } catch (err) {
            loadThread();
        }
    };

    if (loading || !post) {
        return (
            <View style={styles.loaderContainer}>
                <ActivityIndicator color="#6C63FF" size="large" />
                <Text style={styles.loaderText}>SYCHRONIZING THREAD...</Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" />

            <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
                <Pressable onPress={() => router.back()} style={styles.headerAction}>
                    <Ionicons name="chevron-back" size={26} color="white" />
                </Pressable>
                <View style={styles.headerTitleCenter}>
                    <Text style={styles.headerLabel}>DISCUSSION</Text>
                    <Text style={styles.headerSubLabel} numberOfLines={1}>{post.user?.name}</Text>
                </View>
                <Pressable style={styles.headerAction}>
                    <Ionicons name="share-outline" size={22} color="white" />
                </Pressable>
            </View>

            <KeyboardAvoidingView
                style={{ flex: 1 }}
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                keyboardVerticalOffset={0}
            >
                <FlatList
                    ref={flatListRef}
                    data={comments}
                    keyExtractor={(item) => item._id}
                    showsVerticalScrollIndicator={false}
                    refreshControl={
                        <RefreshControl refreshing={refreshing} onRefresh={() => loadThread(true)} tintColor="#6C63FF" />
                    }
                    contentContainerStyle={styles.scrollPadding}
                    ListHeaderComponent={
                        <View style={styles.postWrapper}>
                            <View style={styles.authorRow}>
                                <Image source={{ uri: post.user?.avatar }} style={styles.mainAvatar} />
                                <View style={styles.authorInfo}>
                                    <View style={styles.nameRow}>
                                        <Text style={styles.authorName}>{post.user?.name}</Text>
                                        {post.rankScore > 15 && (
                                            <View style={styles.hotBadge}>
                                                <Ionicons name="flame" size={10} color="#FFAC1C" />
                                                <Text style={styles.hotText}>TRENDING</Text>
                                            </View>
                                        )}
                                    </View>
                                    <Text style={styles.metaText}>Posted {formatDistanceToNow(new Date(post.createdAt))} ago</Text>
                                </View>
                            </View>

                            <Text style={styles.postBody}>{post.content}</Text>

                            {post.highlight && (
                                <View style={styles.highlightCard}>
                                    <FontAwesome name="quote-left" size={14} color="#6C63FF" style={styles.quoteIcon} />
                                    <Text style={styles.highlightText}>{post.highlight}</Text>
                                </View>
                            )}

                            <View style={styles.divider} />

                            <View style={styles.actionRow}>
                                <Pressable style={styles.pillAction} onPress={handleToggleLike}>
                                    <Ionicons
                                        name={post.isLiked ? "heart" : "heart-outline"}
                                        size={18}
                                        color={post.isLiked ? "#FF3B30" : "#888"}
                                    />
                                    <Text style={[styles.actionText, post.isLiked && { color: "#FF3B30" }]}>
                                        {post.likesCount || 0}
                                    </Text>
                                </Pressable>

                                <View style={styles.pillAction}>
                                    <Ionicons name="chatbubble-outline" size={18} color="#888" />
                                    <Text style={styles.actionText}>{post.commentsCount || 0}</Text>
                                </View>
                            </View>
                        </View>
                    }
                    renderItem={({ item }) => (
                        <View style={styles.commentContainer}>
                            <Image source={{ uri: item.author?.avatar }} style={styles.commentAvatar} />
                            <View style={styles.commentContent}>
                                <View style={styles.commentUserHeader}>
                                    <Text style={styles.commentAuthor}>{item.author?.name}</Text>
                                    <Text style={styles.commentTime}>{formatDistanceToNow(new Date(item.createdAt))} ago</Text>
                                </View>
                                <Text style={styles.commentText}>{item.content}</Text>
                            </View>
                        </View>
                    )}
                />

                <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 15) }]}>
                    <View style={styles.inputInnerContainer}>
                        <TextInput
                            style={styles.inputField}
                            placeholder="Share your perspective..."
                            placeholderTextColor="#555"
                            value={newComment}
                            onChangeText={setNewComment}
                            multiline
                        />
                        <Pressable
                            onPress={handlePostComment}
                            style={[styles.sendButton, !newComment.trim() && styles.sendDisabled]}
                            disabled={!newComment.trim() || submitting}
                        >
                            {submitting ? (
                                <ActivityIndicator size="small" color="white" />
                            ) : (
                                <Ionicons name="paper-plane" size={18} color="white" />
                            )}
                        </Pressable>
                    </View>
                </View>
            </KeyboardAvoidingView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#000' },
    loaderContainer: { flex: 1, backgroundColor: '#000', justifyContent: 'center', alignItems: 'center' },
    loaderText: { color: '#444', marginTop: 15, fontSize: 10, fontWeight: '900', letterSpacing: 2 },

    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 8,
        paddingBottom: 12,
        backgroundColor: '#000',
        borderBottomWidth: 1,
        borderBottomColor: '#111',
    },
    headerAction: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center' },
    headerTitleCenter: { alignItems: 'center' },
    headerLabel: { color: '#6C63FF', fontSize: 10, fontWeight: '900', letterSpacing: 1 },
    headerSubLabel: { color: 'white', fontSize: 14, fontWeight: '600', marginTop: 2 },

    scrollPadding: { paddingBottom: 30 },

    postWrapper: { padding: 20, backgroundColor: '#000' },
    authorRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
    mainAvatar: { width: 42, height: 42, borderRadius: 21, borderWeight: 1, borderColor: '#222' },
    authorInfo: { marginLeft: 12 },
    nameRow: { flexDirection: 'row', alignItems: 'center' },
    authorName: { color: 'white', fontWeight: '700', fontSize: 16 },
    metaText: { color: '#555', fontSize: 12, marginTop: 2 },
    postBody: { color: '#EEE', fontSize: 17, lineHeight: 26, fontWeight: '400' },

    hotBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#261C00',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
        marginLeft: 8,
        borderWidth: 1,
        borderColor: '#3D2B00'
    },
    hotText: { color: '#FFAC1C', fontSize: 8, fontWeight: '900', marginLeft: 3 },

    highlightCard: {
        marginTop: 20,
        padding: 16,
        backgroundColor: '#080808',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#111',
    },
    quoteIcon: { marginBottom: 8, opacity: 0.8 },
    highlightText: { color: '#AAA', fontStyle: 'italic', fontSize: 15, lineHeight: 22 },

    divider: { height: 1, backgroundColor: '#111', marginTop: 25 },
    actionRow: { flexDirection: 'row', marginTop: 15 },
    pillAction: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#111',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 20,
        marginRight: 10
    },
    actionText: { color: '#888', fontSize: 13, fontWeight: '600', marginLeft: 6 },

    commentContainer: {
        flexDirection: 'row',
        paddingHorizontal: 20,
        paddingVertical: 16,
        borderTopWidth: 1,
        borderTopColor: '#0A0A0A'
    },
    commentAvatar: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#111' },
    commentContent: { flex: 1, marginLeft: 12 },
    commentUserHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
    commentAuthor: { color: '#FFF', fontWeight: '600', fontSize: 14 },
    commentTime: { color: '#444', fontSize: 11 },
    commentText: { color: '#AAA', fontSize: 14, lineHeight: 20 },

    bottomBar: {
        backgroundColor: '#000',
        paddingHorizontal: 16,
        paddingTop: 12,
        borderTopWidth: 1,
        borderTopColor: '#111'
    },
    inputInnerContainer: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        backgroundColor: '#0A0A0A',
        borderRadius: 24,
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderWidth: 1,
        borderColor: '#1A1A1A'
    },
    inputField: {
        flex: 1,
        color: 'white',
        fontSize: 15,
        paddingHorizontal: 8,
        paddingVertical: 6,
        maxHeight: 120,
    },
    sendButton: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: '#6C63FF',
        justifyContent: 'center',
        alignItems: 'center',
        marginLeft: 8,
    },
    sendDisabled: { backgroundColor: '#222' }
});

export default Discussion;
