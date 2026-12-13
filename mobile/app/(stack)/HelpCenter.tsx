import React, { useState } from "react";
import {
    View, Text, StyleSheet, ScrollView, Pressable,
    TextInput, Platform, StatusBar, LayoutAnimation, Linking
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Header from "@/components/Header";
import ReportBugModal from "@/components/ReportBugModal";

const HelpCenter = () => {
    const [searchQuery, setSearchQuery] = useState("");
    const [showBugModal, setShowBugModal] = useState(false);

    const faqData = [
        {
            id: '1',
            category: 'Library',
            question: 'How do I access Project Gutenberg?',
            answer: 'The Library tab connects you directly to over 70,000 public domain titles. You can browse by category or use the search bar to find specific classics.'
        },
        {
            id: '2',
            category: 'Reading',
            question: 'Customizing the Reading Experience',
            answer: 'Our reader supports three distinct modes for eye comfort: Light (standard), Dark (night reading), and Sepia (classic paper feel). You can toggle these within any book via the appearance menu.'
        },
        {
            id: '3',
            category: 'Offline',
            question: 'Reading without Internet',
            answer: 'Once you download a book, it is stored in your local cache. You can access your entire downloaded collection from the "My Books" section even while offline.'
        },
        {
            id: '4',
            category: 'Community',
            question: 'Sharing Quotes & Highlights',
            answer: 'While reading, select any text to create a Highlight. You can share these directly to the Community feed along with your thoughts or book references.'
        },
        {
            id: '5',
            category: 'Auth',
            question: 'How do I sign in?',
            answer: 'We support secure authentication via Google One-Tap or standard Email/Password login to keep your library synced across devices.'
        },
        {
            id: '6',
            category: 'Performance',
            question: 'Smart Caching',
            answer: 'The app uses an intelligent sync system. It loads the Community feed and latest book metadata into a local cache so you can browse with zero lag.'
        }
    ];

    const filteredFaqs = faqData.filter(faq =>
        faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
        faq.category.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const handleMail = () => {
        Linking.openURL('mailto:judemoses123@gmail.com');
    };

    const renderFaqCard = (item: typeof faqData[0]) => (
        <View key={item.id} style={styles.faqCard}>
            <View style={styles.faqHeader}>
                <Text style={styles.categoryTag}>{item.category}</Text>
            </View>
            <Text style={styles.questionText}>{item.question}</Text>
            <Text style={styles.answerText}>{item.answer}</Text>
        </View>
    );

    return (
        <View style={styles.container}>
            <Header location="Help Center" />

            <View style={styles.searchSection}>
                <View style={styles.searchBar}>
                    <Ionicons name="search" size={18} color="#555" />
                    <TextInput
                        placeholder="Search features..."
                        placeholderTextColor="#555"
                        style={styles.searchInput}
                        value={searchQuery}
                        onChangeText={(text) => {
                            LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                            setSearchQuery(text);
                        }}
                    />
                </View>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>

                <Text style={styles.sectionHeader}>Support</Text>
                <View style={styles.supportRow}>
                    <Pressable style={styles.supportBox} onPress={handleMail}>
                        <View style={[styles.iconCircle, { backgroundColor: '#6C63FF15' }]}>
                            <Ionicons name="mail-outline" size={24} color="#6C63FF" />
                        </View>
                        <Text style={styles.supportLabel}>Mail Us</Text>
                    </Pressable>
                    <Pressable style={styles.supportBox} onPress={() => setShowBugModal(true)}>
                        <View style={[styles.iconCircle, { backgroundColor: '#FF950015' }]}>
                            <Ionicons name="bug-outline" size={24} color="#FF9500" />
                        </View>
                        <Text style={styles.supportLabel}>Report Bug</Text>
                    </Pressable>
                </View>

                <Text style={styles.sectionHeader}>Using the App</Text>
                {filteredFaqs.length > 0 ? (
                    filteredFaqs.map(renderFaqCard)
                ) : (
                    <View style={styles.emptySearch}>
                        <Ionicons name="help-buoy-outline" size={40} color="#222" />
                        <Text style={styles.emptyText}>No articles found</Text>
                    </View>
                )}
            </ScrollView>
            <ReportBugModal visible={showBugModal} onClose={() => setShowBugModal(false)} />
        </View>
    );
};

export default HelpCenter;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#050505",
        paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0
    },
    scrollContent: { paddingBottom: 40 },
    searchSection: { padding: 16 },
    searchBar: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#121212',
        paddingHorizontal: 16,
        height: 50,
        borderRadius: 15,
        borderWidth: 1,
        borderColor: '#1A1A1A'
    },
    searchInput: { flex: 1, marginLeft: 10, color: 'white', fontSize: 15 },
    supportRow: { flexDirection: 'row', paddingHorizontal: 16, gap: 12, marginBottom: 32 },
    supportBox: {
        flex: 1,
        backgroundColor: '#121212',
        borderRadius: 24,
        padding: 20,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#1A1A1A'
    },
    iconCircle: {
        width: 52,
        height: 52,
        borderRadius: 26,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 10
    },
    supportLabel: { color: 'white', fontWeight: '700', fontSize: 14 },
    sectionHeader: { color: "#444", fontSize: 12, fontWeight: "800", marginLeft: 24, marginBottom: 12, textTransform: 'uppercase', letterSpacing: 1 },
    faqCard: {
        backgroundColor: "#121212",
        marginHorizontal: 16,
        marginBottom: 16,
        padding: 20,
        borderRadius: 24,
        borderWidth: 1,
        borderColor: "#1A1A1A",
    },
    faqHeader: { marginBottom: 8 },
    categoryTag: {
        color: '#6C63FF',
        fontSize: 10,
        fontWeight: '800',
        backgroundColor: '#6C63FF15',
        alignSelf: 'flex-start',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 6
    },
    questionText: { color: 'white', fontSize: 16, fontWeight: '700', marginBottom: 10 },
    answerText: { color: '#AAA', fontSize: 14, lineHeight: 22 },
    emptySearch: { alignItems: 'center', marginTop: 40 },
    emptyText: { color: '#444', marginTop: 12, fontSize: 14 }
});
