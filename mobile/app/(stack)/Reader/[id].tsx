import React, { useEffect, useState, useCallback, useMemo } from "react";
import { Platform, StatusBar, StyleSheet, Text, View, Pressable, ActivityIndicator, Modal } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import EPUBReader from "@/components/EPUBReader";
import { gutendex, api } from "@/services/api";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const Reader = () => {
    const { id } = useLocalSearchParams();
    const insets = useSafeAreaInsets();
    const [book, setBook] = useState<any>(null);
    const [savedProgress, setSavedProgress] = useState(0);
    const [currentChapter, setCurrentChapter] = useState("Introduction");
    const [showSettings, setShowSettings] = useState(false);
    const [fontSize, setFontSize] = useState(110);
    const [theme, setTheme] = useState<'dark' | 'light' | 'sepia'>('dark');
    const [isLoading, setIsLoading] = useState(true);

    const colors = useMemo(() => ({
        dark: { bg: '#121212', text: '#E0E0E0', accent: '#BB86FC', surface: '#1E1E1E', border: '#2C2C2C' },
        light: { bg: '#FFFFFF', text: '#1A1A1A', accent: '#6200EE', surface: '#F5F5F5', border: '#E0E0E0' },
        sepia: { bg: '#F4ECD8', text: '#5B4636', accent: '#8D6E63', surface: '#EBE3CF', border: '#D6CCB8' }
    }), []);

    const active = colors[theme];

    const loadBookData = useCallback(async () => {
        try {
            setIsLoading(true);
            const [bookRes, progressRes] = await Promise.all([
                gutendex.get(`/books/${id}`),
                api.get(`/books/check/${id}`).catch(() => null)
            ]);
            if (bookRes.status === 200) setBook(bookRes.data);
            if (progressRes?.data) {
                setSavedProgress(progressRes.data.progress || 0);
                setCurrentChapter(progressRes.data.lastChapter || "Introduction");
            }
        } catch (err) {
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    }, [id]);

    const updateProgress = useCallback(async (percentage: number, chapterName?: string) => {
        if (chapterName) setCurrentChapter(chapterName);
        setSavedProgress(percentage);
        try {
            await api.patch(`/books/${id}/progress`, {
                progress: Math.round(percentage),
                lastChapter: chapterName || "Current Section"
            });
        } catch (err) { /* Silent fail */ }
    }, [id]);

    useEffect(() => { if (id) loadBookData(); }, [id, loadBookData]);

    if (isLoading) return (
        <View style={[styles.center, { backgroundColor: active.bg }]}>
            <ActivityIndicator size="small" color={active.accent} />
        </View>
    );

    return (
        <View style={[styles.container, { backgroundColor: active.bg }]}>
            <StatusBar barStyle={theme === 'light' ? "dark-content" : "light-content"} />

            {/* Modern Slim Header */}
            <View style={[styles.header, { paddingTop: insets.top, borderBottomColor: active.border }]}>
                <Pressable onPress={() => router.back()} style={styles.iconButton}>
                    <Ionicons name="chevron-back" size={24} color={active.text} />
                </Pressable>

                <View style={styles.titleContainer}>
                    <Text numberOfLines={1} style={[styles.bookTitle, { color: active.accent }]}>{book?.title}</Text>
                    <Text numberOfLines={1} style={[styles.chapterTitle, { color: active.text }]}>{currentChapter?.replace(/[\r\n]+/g, ' ').trim()}</Text>
                </View>

                <Pressable onPress={() => setShowSettings(true)} style={styles.iconButton}>
                    <Ionicons name="text" size={20} color={active.text} />
                </Pressable>

                {/* Progress Bar under header */}
                <View style={[styles.progressBarBase, { backgroundColor: active.border }]}>
                    <View style={[styles.progressBarFill, { width: `${savedProgress}%`, backgroundColor: active.accent }]} />
                </View>
            </View>

            <EPUBReader
                uri={book?.formats["text/html"] || book?.formats["text/plain; charset=utf-8"]}
                fontSize={fontSize}
                theme={theme}
                initialProgress={savedProgress}
                onProgressChange={(loc) => updateProgress(loc.percentage, loc.chapterName)}
            />

            {/* Professional Settings Modal */}
            <Modal visible={showSettings} transparent animationType="fade">
                <Pressable style={styles.modalOverlay} onPress={() => setShowSettings(false)}>
                    <View style={[styles.settingsCard, { backgroundColor: active.surface, borderColor: active.border }]}>
                        <Text style={[styles.settingsHeading, { color: active.text }]}>Appearance</Text>

                        <View style={styles.settingRow}>
                            <Pressable onPress={() => setFontSize(f => Math.max(80, f - 10))} style={[styles.btn, { backgroundColor: active.border }]}>
                                <Text style={{ color: active.text }}>A-</Text>
                            </Pressable>
                            <Text style={[styles.fontSizeText, { color: active.text }]}>{fontSize}%</Text>
                            <Pressable onPress={() => setFontSize(f => Math.min(200, f + 10))} style={[styles.btn, { backgroundColor: active.border }]}>
                                <Text style={{ color: active.text }}>A+</Text>
                            </Pressable>
                        </View>

                        <View style={styles.themeRow}>
                            {(['light', 'sepia', 'dark'] as const).map((t) => (
                                <Pressable
                                    key={t}
                                    onPress={() => setTheme(t)}
                                    style={[styles.themeCircle, {
                                        backgroundColor: colors[t].bg,
                                        borderColor: theme === t ? active.accent : active.border,
                                        borderWidth: theme === t ? 2 : 1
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
    header: { height: Platform.OS === 'ios' ? 100 : 80, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, borderBottomWidth: 0.5 },
    titleContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 10,
    },
    bookTitle: {
        fontSize: 10,
        fontWeight: 'bold',
        textTransform: 'uppercase',
        letterSpacing: 1,
        opacity: 0.7,
        marginBottom: 0,
    },
    chapterTitle: {
        fontSize: 14,
        fontWeight: '600',
        textAlign: 'center',
        width: '100%', // Ensures the text uses the full width of the container for truncation
        includeFontPadding: false, // Removes extra vertical space on Android
    },
    iconButton: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },
    progressBarBase: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 2 },
    progressBarFill: { height: '100%' },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
    settingsCard: { width: '80%', padding: 24, borderRadius: 20, borderWidth: 1, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 10, elevation: 5 },
    settingsHeading: { fontSize: 16, fontWeight: 'bold', marginBottom: 20, textAlign: 'center' },
    settingRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
    themeRow: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center' },
    btn: { paddingVertical: 8, paddingHorizontal: 20, borderRadius: 10 },
    fontSizeText: { fontSize: 16, fontWeight: '500' },
    themeCircle: { width: 45, height: 45, borderRadius: 22.5 }
});

export default Reader;