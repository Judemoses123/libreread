import React, { useEffect, useState, useCallback, useMemo } from "react";
import {
    Modal,
    View,
    Text,
    StyleSheet,
    Pressable,
    TextInput,
    KeyboardAvoidingView,
    Platform,
    Image,
    FlatList,
    ActivityIndicator,
    SafeAreaView,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { gutendex, api } from "@/services/api";

type Props = {
    visible: boolean;
    onClose: () => void;
};

const CreatePostModal = ({ visible, onClose }: Props) => {
    const [content, setContent] = useState("");
    const [highlight, setHighlight] = useState("");
    const [attachHighlight, setAttachHighlight] = useState(false);
    const [selectedBook, setSelectedBook] = useState<any | null>(null);

    // Book Search State
    const [books, setBooks] = useState<any[]>([]);
    const [page, setPage] = useState(1);
    const [search, setSearch] = useState("");
    const [isFetching, setIsFetching] = useState(false);
    const [mode, setMode] = useState<"compose" | "search">("compose");

    const canPost = content.trim().length > 0;

    const getBooks = useCallback(async () => {
        if (isFetching) return;
        setIsFetching(true);
        try {
            const res = await gutendex.get(`/books/?page=${page}`);
            const newBooks = res.data.results;
            setBooks(prev => {
                const existing = new Set(prev.map(b => b.id));
                return [...prev, ...newBooks.filter((b: any) => !existing.has(b.id))];
            });
        } catch (err) {
            console.error("Fetch failed:", err);
        } finally {
            setIsFetching(false);
        }
    }, [page, isFetching]);

    useEffect(() => {
        if (mode === "search") getBooks();
    }, [getBooks, mode]);

    const filteredBooks = useMemo(() => {
        return books.filter(b => b.title.toLowerCase().includes(search.toLowerCase()));
    }, [books, search]);

    const submitPost = async () => {
        if (!canPost) return;
        const payload: any = { content: content.trim() };
        if (attachHighlight && highlight.trim()) payload.highlight = highlight.trim();
        if (selectedBook) {
            payload.book = {
                gutenId: selectedBook.id,
                title: selectedBook.title,
                cover: selectedBook.formats?.["image/jpeg"],
            };
        }

        try {
            await api.post("/posts", payload);
            resetAndClose();
        } catch (err) {
            console.error("Create post failed:", err);
        }
    };

    const resetAndClose = () => {
        setContent("");
        setHighlight("");
        setAttachHighlight(false);
        setSelectedBook(null);
        setBooks([]);
        setPage(1);
        setSearch("");
        setMode("compose");
        onClose();
    };

    const renderBookItem = ({ item }: { item: any }) => (
        <Pressable
            style={styles.searchItem}
            onPress={() => {
                setSelectedBook(item);
                setMode("compose");
            }}
        >
            <Image 
                source={{ uri: item.formats?.["image/jpeg"] }} 
                style={styles.searchBookCover} 
            />
            <View style={styles.searchItemTextContainer}>
                <Text style={styles.searchText} numberOfLines={1}>{item.title}</Text>
                <Text style={styles.searchAuthorText}>{item.authors?.[0]?.name || "Unknown Author"}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#444" />
        </Pressable>
    );

    return (
        <Modal visible={visible} animationType="slide" transparent statusBarTranslucent>
            <View style={styles.overlay}>
                <KeyboardAvoidingView
                    behavior={Platform.OS === "ios" ? "padding" : "height"}
                    style={styles.keyboardView}
                >
                    <View style={styles.modalContent}>
                        {/* Drag Handle */}
                        <View style={styles.dragHandle} />

                        {/* Header */}
                        <View style={styles.header}>
                            <Pressable onPress={mode === "search" ? () => setMode("compose") : resetAndClose} style={styles.iconBtn}>
                                <Ionicons name={mode === "search" ? "arrow-back" : "close"} size={24} color="#FFF" />
                            </Pressable>
                            <Text style={styles.title}>{mode === "search" ? "Select a Book" : "New Post"}</Text>
                            <Pressable
                                onPress={submitPost}
                                disabled={!canPost || mode === "search"}
                                style={[styles.postBtn, { opacity: canPost && mode !== "search" ? 1 : 0.4 }]}
                            >
                                <Text style={styles.postText}>Post</Text>
                            </Pressable>
                        </View>

                        {mode === "compose" ? (
                            <View style={styles.composeContainer}>
                                <TextInput
                                    placeholder="Share a thought, reaction, or insight…"
                                    placeholderTextColor="#666"
                                    multiline
                                    autoFocus
                                    value={content}
                                    onChangeText={setContent}
                                    style={styles.mainInput}
                                />

                                {selectedBook && (
                                    <View style={styles.attachedBookCard}>
                                        <Image source={{ uri: selectedBook.formats?.["image/jpeg"] }} style={styles.bookCoverSmall} />
                                        <Text style={styles.bookTitleSmall} numberOfLines={1}>{selectedBook.title}</Text>
                                        <Pressable onPress={() => setSelectedBook(null)}>
                                            <Ionicons name="close-circle" size={20} color="#666" />
                                        </Pressable>
                                    </View>
                                )}

                                {attachHighlight && (
                                    <View style={styles.highlightWrapper}>
                                        <View style={styles.quoteBar} />
                                        <TextInput
                                            placeholder="Paste the quote here..."
                                            placeholderTextColor="#555"
                                            value={highlight}
                                            onChangeText={setHighlight}
                                            multiline
                                            style={styles.highlightInput}
                                        />
                                    </View>
                                )}

                                <View style={styles.bottomToolbar}>
                                    <Pressable 
                                        style={[styles.toolLink, attachHighlight && styles.activeTool]} 
                                        onPress={() => setAttachHighlight(!attachHighlight)}
                                    >
                                        <Ionicons name="bookmark-outline" size={22} color={attachHighlight ? "#FFD166" : "#888"} />
                                        <Text style={[styles.toolLinkText, attachHighlight && { color: "#FFD166" }]}>Quote</Text>
                                    </Pressable>
                                    
                                    <Pressable style={styles.toolLink} onPress={() => setMode("search")}>
                                        <Ionicons name="book-outline" size={22} color="#888" />
                                        <Text style={styles.toolLinkText}>{selectedBook ? "Change Book" : "Link Book"}</Text>
                                    </Pressable>
                                </View>
                            </View>
                        ) : (
                            <View style={styles.searchView}>
                                <View style={styles.searchBar}>
                                    <Ionicons name="search" size={20} color="#666" />
                                    <TextInput
                                        placeholder="Search by title..."
                                        placeholderTextColor="#666"
                                        value={search}
                                        onChangeText={setSearch}
                                        style={styles.searchTextInput}
                                        autoFocus
                                    />
                                </View>
                                <FlatList
                                    data={filteredBooks}
                                    keyExtractor={item => item.id.toString()}
                                    renderItem={renderBookItem}
                                    keyboardShouldPersistTaps="handled"
                                    onEndReached={() => setPage(p => p + 1)}
                                    ListFooterComponent={isFetching ? <ActivityIndicator style={{ margin: 20 }} /> : null}
                                    contentContainerStyle={{ paddingBottom: 40 }}
                                />
                            </View>
                        )}
                    </View>
                </KeyboardAvoidingView>
            </View>
        </Modal>
    );
};

export default CreatePostModal;

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: "rgba(0,0,0,0.75)",
        justifyContent: "flex-end",
    },
    keyboardView: {
        width: "100%",
    },
    modalContent: {
        backgroundColor: "#121212",
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        minHeight: "60%",
        maxHeight: "90%",
        paddingBottom: Platform.OS === "ios" ? 40 : 20,
    },
    dragHandle: {
        width: 40,
        height: 5,
        backgroundColor: "#333",
        borderRadius: 10,
        alignSelf: "center",
        marginTop: 10,
    },
    header: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingHorizontal: 20,
        paddingVertical: 15,
        borderBottomWidth: 0.5,
        borderBottomColor: "#222",
    },
    iconBtn: {
        padding: 4,
    },
    title: {
        color: "#FFF",
        fontSize: 17,
        fontWeight: "700",
    },
    postBtn: {
        backgroundColor: "#6C63FF",
        paddingHorizontal: 18,
        paddingVertical: 8,
        borderRadius: 20,
    },
    postText: {
        color: "#FFF",
        fontWeight: "700",
        fontSize: 14,
    },
    composeContainer: {
        padding: 20,
    },
    mainInput: {
        color: "#FFF",
        fontSize: 18,
        lineHeight: 26,
        minHeight: 150,
        textAlignVertical: "top",
    },
    attachedBookCard: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#1E1E1E",
        borderRadius: 12,
        padding: 10,
        marginTop: 15,
        borderWidth: 1,
        borderColor: "#333",
    },
    bookCoverSmall: {
        width: 30,
        height: 45,
        borderRadius: 4,
        marginRight: 12,
    },
    bookTitleSmall: {
        color: "#CCC",
        flex: 1,
        fontSize: 14,
        fontWeight: "500",
    },
    highlightWrapper: {
        flexDirection: "row",
        marginTop: 20,
        backgroundColor: "#1A1A1A",
        borderRadius: 8,
        overflow: "hidden",
    },
    quoteBar: {
        width: 4,
        backgroundColor: "#FFD166",
    },
    highlightInput: {
        flex: 1,
        color: "#AAA",
        padding: 12,
        fontSize: 15,
        fontStyle: "italic",
    },
    bottomToolbar: {
        flexDirection: "row",
        marginTop: 25,
        gap: 15,
    },
    toolLink: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#1E1E1E",
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 20,
        gap: 6,
    },
    activeTool: {
        backgroundColor: "rgba(255, 209, 102, 0.1)",
        borderColor: "#FFD166",
        borderWidth: 0.5,
    },
    toolLinkText: {
        color: "#888",
        fontSize: 13,
        fontWeight: "600",
    },
    searchView: {
        flex: 1,
        paddingHorizontal: 20,
    },
    searchBar: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#1E1E1E",
        borderRadius: 12,
        paddingHorizontal: 12,
        height: 45,
        marginVertical: 15,
    },
    searchTextInput: {
        flex: 1,
        color: "#FFF",
        marginLeft: 10,
        fontSize: 16,
    },
    searchItem: {
        flexDirection: "row",
        alignItems: "center",
        paddingVertical: 12,
        borderBottomWidth: 0.5,
        borderBottomColor: "#222",
    },
    searchBookCover: {
        width: 40,
        height: 60,
        borderRadius: 4,
        backgroundColor: "#333",
    },
    searchItemTextContainer: {
        flex: 1,
        marginLeft: 15,
    },
    searchText: {
        color: "#FFF",
        fontSize: 15,
        fontWeight: "600",
    },
    searchAuthorText: {
        color: "#666",
        fontSize: 13,
        marginTop: 2,
    },
});