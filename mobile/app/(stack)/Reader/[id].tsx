import React, { useEffect, useState, useCallback, useMemo } from "react";
import { StyleSheet, Text, View, Pressable, ActivityIndicator, Modal, StatusBar } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import EPUBReader from "@/components/EPUBReader";
import { api, gutendex } from "@/services/api";
import { StorageService } from "@/services/StorageService";
import * as FileSystem from 'expo-file-system/legacy';

const Reader = () => {
    const { id } = useLocalSearchParams();
    const insets = useSafeAreaInsets();

    const [bookSource, setBookSource] = useState<{ uri: string; title: string } | null>(null);
    const [meta, setMeta] = useState({ progress: 0, chapter: "Opening..." });
    const [theme, setTheme] = useState<'dark' | 'light' | 'sepia'>('dark');
    const [fontSize, setFontSize] = useState(110);
    const [showSettings, setShowSettings] = useState(false);
    const [booting, setBooting] = useState(true);

    const active = useMemo(() => ({
        dark: { bg: '#121212', text: '#E0E0E0', accent: '#BB86FC', border: '#2C2C2C' },
        light: { bg: '#FFFFFF', text: '#1A1A1A', accent: '#6200EE', border: '#E0E0E0' },
        sepia: { bg: '#F4ECD8', text: '#5B4636', accent: '#8D6E63', border: '#D6CCB8' }
    }[theme]), [theme]);

    /**
     * Handled: Dynamic path resolution and fallback to API.
     */
    const setup = useCallback(async () => {
        try {
            setBooting(true);
            console.log(`[Reader] Initializing book ID: ${id}`);

            // 1. Get current, verified data from StorageService
            // This helper already reconstructs the path based on the current session's documentDirectory
            const offlineData = await StorageService.getOfflineBook(String(id));

            // 2. Check if we have a valid local source
            if (offlineData?.localUri) {
                // We use the 'nativePath' (no file://) for FileSystem methods 
                // and 'localUri' (with file://) for the EPUBReader component
                const pathForRead = offlineData.nativePath;

                try {
                    // Double-verify existence immediately before reading
                    const verify = await FileSystem.getInfoAsync(offlineData.localUri);

                    if (!verify.exists) {
                        throw new Error("Disk sync error: Database entry exists but file is missing.");
                    }

                    // If you need the string content for something, read it here.
                    // Otherwise, EPUBReader usually handles the URI itself.
                    // const content = await FileSystem.readAsStringAsync(pathForRead);

                    setBookSource({
                        uri: offlineData.localUri,
                        title: offlineData.title || "Unknown Title"
                    });

                    setMeta({
                        progress: offlineData.progress || 0,
                        chapter: offlineData.last_chapter || "Opening..."
                    });

                    console.log("[Reader] Loaded from verified local storage.");
                    return; // Exit successfully
                } catch (readError) {
                    console.warn("[Reader] Local read failed, falling back to network.", readError);
                    // Don't return; let it fall through to the API logic below
                }
            }

            // 3. Fallback: Network Request
            console.log("[Reader] Fetching book from network...");
            const res = await gutendex.get(`/books/${id}`);
            const gutData = res.data;

            const remoteUri = gutData.formats["text/html"] ||
                gutData.formats["text/plain; charset=utf-8"] ||
                gutData.formats["application/epub+zip"];

            if (!remoteUri) throw new Error("No compatible format found for this book.");

            setBookSource({
                uri: remoteUri,
                title: gutData.title
            });

        } catch (e) {
            console.error("[Reader] Setup Failure:", e);
            // Optional: Show a Toast or Error UI to the user here
        } finally {
            setBooting(false);
        }
    }, [id]);

    useEffect(() => { setup(); }, [setup]);

    const handleProgress = useCallback((d: { percentage: number, chapterName: string }) => {
        setMeta({ progress: d.percentage, chapter: d.chapterName });

        // Save locally for offline use
        StorageService.updateProgress(String(id), d.percentage, d.chapterName);

        // Sync with cloud (silent fail)
        api.patch(`/books/${id}/progress`, {
            progress: d.percentage,
            lastChapter: d.chapterName
        }).catch(() => { });
    }, [id]);

    if (booting) return (
        <View style={[styles.center, { backgroundColor: active.bg }]}>
            <ActivityIndicator color={active.accent} size="large" />
        </View>
    );

    return (
        <View style={[styles.container, { backgroundColor: active.bg }]}>
            <StatusBar barStyle={theme === 'light' ? 'dark-content' : 'light-content'} />

            {/* Header */}
            <View style={[styles.header, { paddingTop: insets.top + 8, borderBottomColor: active.border }]}>
                <Pressable onPress={() => router.back()} style={styles.iconBtn}>
                    <Ionicons name="close-outline" size={28} color={active.text} />
                </Pressable>

                <View style={styles.titleArea}>
                    <Text numberOfLines={1} style={[styles.capTxt, { color: active.text }]}>{meta.chapter}</Text>
                    <Text numberOfLines={1} style={[styles.subTxt, { color: active.accent }]}>{bookSource?.title}</Text>
                </View>

                <Pressable onPress={() => setShowSettings(true)} style={styles.iconBtn}>
                    <Ionicons name="text" size={22} color={active.text} />
                </Pressable>

                <View style={styles.progressTrack}>
                    <View style={[styles.progressFill, { width: `${meta.progress}%`, backgroundColor: active.accent }]} />
                </View>
            </View>

            {/* Content Area */}
            {bookSource && (
                <EPUBReader
                    uri={bookSource.uri}
                    fontSize={fontSize}
                    theme={theme}
                    initialProgress={meta.progress}
                    onProgressChange={handleProgress}
                />
            )}

            {/* Settings UI */}
            <Modal visible={showSettings} animationType="slide" transparent>
                <Pressable style={styles.overlay} onPress={() => setShowSettings(false)}>
                    <View style={[styles.sheet, { backgroundColor: active.bg, borderTopColor: active.border }]}>
                        <View style={styles.handle} />

                        <View style={styles.settingRow}>
                            <Pressable style={styles.btn} onPress={() => setFontSize(s => Math.max(80, s - 10))}>
                                <Text style={{ color: active.text }}>A-</Text>
                            </Pressable>
                            <Text style={{ color: active.text, fontWeight: 'bold' }}>{fontSize}%</Text>
                            <Pressable style={styles.btn} onPress={() => setFontSize(s => Math.min(200, s + 10))}>
                                <Text style={{ color: active.text }}>A+</Text>
                            </Pressable>
                        </View>

                        <View style={styles.themeRow}>
                            {(['light', 'sepia', 'dark'] as const).map(t => (
                                <Pressable
                                    key={t}
                                    onPress={() => setTheme(t)}
                                    style={[styles.themeBox, {
                                        backgroundColor: t === 'sepia' ? '#F4ECD8' : t === 'light' ? '#FFF' : '#1E1E1E',
                                        borderColor: theme === t ? active.accent : active.border
                                    }]}
                                />
                            ))}
                        </View>
                    </View>
                </Pressable>
            </Modal>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingBottom: 15, borderBottomWidth: 0.5 },
    iconBtn: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center' },
    titleArea: { flex: 1, alignItems: 'center', paddingHorizontal: 10 },
    capTxt: { fontSize: 14, fontWeight: '700' },
    subTxt: { fontSize: 10, textTransform: 'uppercase', marginTop: 2, fontWeight: '600' },
    progressTrack: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 3, backgroundColor: 'rgba(0,0,0,0.05)' },
    progressFill: { height: '100%' },
    overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
    sheet: { padding: 25, borderTopLeftRadius: 25, borderTopRightRadius: 25, borderTopWidth: 1 },
    handle: { width: 40, height: 5, borderRadius: 3, backgroundColor: '#888', alignSelf: 'center', marginBottom: 20 },
    settingRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 30 },
    btn: { width: 60, height: 45, borderRadius: 12, backgroundColor: 'rgba(150,150,150,0.1)', justifyContent: 'center', alignItems: 'center' },
    themeRow: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 20 },
    themeBox: { width: 55, height: 55, borderRadius: 28, borderWidth: 3 }
});

export default Reader;