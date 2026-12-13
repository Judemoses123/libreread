import React, { useEffect, useState, useCallback, useMemo, useRef } from "react";
import { StyleSheet, Text, View, Pressable, ActivityIndicator, Modal, StatusBar } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as FileSystem from 'expo-file-system/legacy';

import EPUBReader from "@/components/EPUBReader";
import { useSelector } from "react-redux";
import { api, gutendex } from "@/services/api";
import { StorageService } from "@/services/StorageService";
import { TTS } from "@/services/SpeechEngine";

const Reader = () => {
    const { id } = useLocalSearchParams();
    const insets = useSafeAreaInsets();
    const isLoggedIn = useSelector((state: any) => state.auth.isAuthenticated);
    const lastSync = useRef(0);
    const latest = useRef<{ progress: number; chapter: string } | null>(null);

    const syncProgress = useCallback(() => {
        if (!isLoggedIn || !latest.current) return;
        lastSync.current = Date.now();
        api.patch(`/books/${id}/progress`, {
            progress: latest.current.progress,
            lastChapter: latest.current.chapter,
        }).catch(() => {});
    }, [id, isLoggedIn]);

    useEffect(() => () => syncProgress(), [syncProgress]);

    const [bookSource, setBookSource] = useState<{ uri: string; title: string } | null>(null);
    const [meta, setMeta] = useState({ progress: 0, chapter: "Opening..." });
    const [theme, setTheme] = useState<'dark' | 'light' | 'sepia'>('dark');
    const [fontSize, setFontSize] = useState(110);
    const [showSettings, setShowSettings] = useState(false);
    const [booting, setBooting] = useState(true);

    const [isReading, setIsReading] = useState(false);
    const [isSynthesizing, setIsSynthesizing] = useState(false);
    const [readingIndex, setReadingIndex] = useState(0);
    const [fullText, setFullText] = useState("");

    const speechQueue = useRef<string[]>([]);
    const currentChunkIdx = useRef(0);
    const totalCharsProcessed = useRef(0);

    const active = useMemo(() => ({
        dark: { bg: '#121212', text: '#E0E0E0', accent: '#BB86FC', border: '#2C2C2C' },
        light: { bg: '#FFFFFF', text: '#1A1A1A', accent: '#6200EE', border: '#E0E0E0' },
        sepia: { bg: '#F4ECD8', text: '#5B4636', accent: '#8D6E63', border: '#D6CCB8' }
    }[theme]), [theme]);

    useEffect(() => {
        const setup = async () => {
            try {
                setBooting(true);
                const offlineData = await StorageService.getOfflineBook(String(id));

                if (offlineData?.localUri) {
                    const verify = await FileSystem.getInfoAsync(offlineData.localUri);
                    if (verify.exists) {
                        setBookSource({ uri: offlineData.localUri, title: offlineData.title || "Unknown" });
                        setMeta({ progress: offlineData.progress || 0, chapter: offlineData.last_chapter || "Opening..." });
                        return;
                    }
                }

                const res = await gutendex.get(`/books/${id}`);
                const remoteUri = res.data.formats["text/html"] || res.data.formats["application/epub+zip"];
                setBookSource({ uri: remoteUri, title: res.data.title });
            } catch (e) {
                console.error("Reader setup failed", e);
            } finally {
                setBooting(false);
            }
        };

        setup();
        return () => { setIsReading(false); };
    }, [id]);

    const toggleAutoRead = async () => {
        if (isReading) {
            setIsReading(false);
            setIsSynthesizing(false);
            return;
        }

        if (!fullText) {
            console.warn("No text to read yet");
            return;
        }

        const cleanedText = TTS.clean(fullText);
        const chunks = cleanedText.match(/[^.!?]+[.!?]*/g) || [cleanedText];

        speechQueue.current = chunks;
        currentChunkIdx.current = 0;
        totalCharsProcessed.current = 0;

        setIsReading(true);
        let active = true;

        const speakNext = async (idx: number) => {
            if (!active || idx >= chunks.length) {
                setIsReading(false);
                return;
            }

            try {
                setIsSynthesizing(true);
                await TTS.speak(chunks[idx]);
                setIsSynthesizing(false);

                totalCharsProcessed.current += chunks[idx].length;

                speakNext(idx + 1);
            } catch (e) {
                console.error("Speech failed", e);
                setIsReading(false);
            }
        };

        speakNext(0);
    };

    if (booting) return (
        <View style={[styles.center, { backgroundColor: active.bg }]}>
            <ActivityIndicator color={active.accent} size="large" />
        </View>
    );

    return (
        <View style={[styles.container, { backgroundColor: active.bg }]}>
            <StatusBar barStyle={theme === 'light' ? 'dark-content' : 'light-content'} />

            {isSynthesizing && (
                <View style={[styles.loaderContainer, { backgroundColor: active.bg + 'CC' }]}>
                    <ActivityIndicator size="small" color={active.accent} />
                    <Text style={[styles.loaderText, { color: active.text }]}>Generating Voice...</Text>
                </View>
            )}

            <View style={[styles.header, { paddingTop: insets.top + 8, borderBottomColor: active.border }]}>
                <Pressable onPress={() => router.back()} style={styles.iconBtn}>
                    <Ionicons name="close-outline" size={28} color={active.text} />
                </Pressable>

                <View style={styles.titleArea}>
                    <Text numberOfLines={1} style={[styles.capTxt, { color: active.text }]}>{meta.chapter}</Text>
                    <Text numberOfLines={1} style={[styles.subTxt, { color: active.accent }]}>{bookSource?.title}</Text>
                </View>

                <Pressable onPress={() => setShowSettings(true)} style={styles.iconBtn}>
                    <Ionicons name="settings-outline" size={22} color={active.text} />
                </Pressable>

                <View style={styles.progressTrack}>
                    <View style={[styles.progressFill, { width: `${meta.progress}%`, backgroundColor: active.accent }]} />
                </View>
            </View>

            {bookSource && (
                <EPUBReader
                    uri={bookSource.uri}
                    fontSize={fontSize}
                    theme={theme}
                    initialProgress={meta.progress}
                    onProgressChange={(d) => {
                        setMeta({ progress: d.percentage, chapter: d.chapterName });
                        StorageService.updateProgress(String(id), d.percentage, d.chapterName);
                        latest.current = { progress: d.percentage, chapter: d.chapterName };
                        if (Date.now() - lastSync.current > 15000) syncProgress();
                    }}
                    readingIndex={readingIndex}
                    onTextExtracted={setFullText}
                />
            )}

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
    capTxt: { fontSize: 13, fontWeight: '700' },
    subTxt: { fontSize: 10, textTransform: 'uppercase', marginTop: 2, fontWeight: '600', opacity: 0.8 },
    progressTrack: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 2, backgroundColor: 'rgba(0,0,0,0.05)' },
    progressFill: { height: '100%' },
    overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
    sheet: { padding: 25, marginBottom: 30, borderTopLeftRadius: 30, borderTopRightRadius: 30, borderTopWidth: 1 },
    handle: { width: 35, height: 4, borderRadius: 2, backgroundColor: '#888', alignSelf: 'center', marginBottom: 25 },
    settingRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 35 },
    btn: { width: 65, height: 45, borderRadius: 15, backgroundColor: 'rgba(150,150,150,0.15)', justifyContent: 'center', alignItems: 'center' },
    themeRow: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 10 },
    themeBox: { width: 50, height: 50, borderRadius: 25, borderWidth: 3 },
    loaderContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        position: 'absolute',
        top: 110,
        zIndex: 10,
        alignSelf: 'center',
        paddingVertical: 10,
        paddingHorizontal: 20,
        borderRadius: 25,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
        elevation: 5,
    },
    loaderText: {
        marginLeft: 10,
        fontSize: 13,
        fontWeight: '700',
    },
});

export default Reader;
