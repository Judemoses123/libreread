import React from "react";
import {
    View, Text, StyleSheet, ScrollView, Pressable,
    Linking, Platform, StatusBar
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Header from "@/components/Header";

const Gutenberg = () => {
    const openLink = (url: string) => {
        Linking.openURL(url).catch(err => console.error("Couldn't load page", err));
    };

    return (
        <View style={styles.container}>
            <Header location="About Gutenberg" />

            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
            >
                <View style={styles.heroCard}>
                    <View style={styles.iconCircle}>
                        <Ionicons name="library" size={32} color="#6C63FF" />
                    </View>
                    <Text style={styles.heroTitle}>Project Gutenberg</Text>
                    <Text style={styles.heroSubtitle}>Free eBooks since 1971</Text>
                </View>

                <Text style={styles.sectionHeader}>The Mission</Text>
                <View style={styles.card}>
                    <Text style={styles.descriptionText}>
                        Project Gutenberg is a library of over 70,000 free eBooks.
                        It was founded by Michael Hart, the inventor of the eBook,
                        with the mission to encourage the creation and distribution of eBooks.
                    </Text>
                </View>

                <Text style={styles.sectionHeader}>Legal & Licensing</Text>
                <View style={styles.card}>
                    <View style={styles.legalRow}>
                        <Ionicons name="checkmark-shield-outline" size={20} color="#4CD964" />
                        <Text style={styles.legalTitle}>Public Domain</Text>
                    </View>
                    <Text style={styles.descriptionText}>
                        Most books in the collection are in the public domain in the USA.
                        This means the copyright has expired, allowing for free use.
                    </Text>

                    <View style={[styles.legalRow, { marginTop: 16 }]}>
                        <Ionicons name="alert-circle-outline" size={20} color="#FF9500" />
                        <Text style={styles.legalTitle}>The Trademark</Text>
                    </View>
                    <Text style={styles.descriptionText}>
                        The name "Project Gutenberg" is a registered trademark. While the texts are
                        often free, using the trademark carries specific obligations under the
                        <Text style={styles.linkText} onPress={() => openLink('https://www.gutenberg.org/policy/license.html')}> Full License</Text>.
                    </Text>
                </View>

                <Text style={styles.sectionHeader}>Resources</Text>
                <View style={styles.linkGroup}>
                    <Pressable style={styles.linkItem} onPress={() => openLink('https://www.gutenberg.org')}>
                        <Ionicons name="globe-outline" size={20} color="#6C63FF" />
                        <Text style={styles.linkItemText}>Official Website</Text>
                        <Ionicons name="open-outline" size={16} color="#444" />
                    </Pressable>
                    <View style={styles.divider} />
                    <Pressable style={styles.linkItem} onPress={() => openLink('https://www.gutenberg.org/policy/terms_of_use.html')}>
                        <Ionicons name="document-text-outline" size={20} color="#6C63FF" />
                        <Text style={styles.linkItemText}>Terms of Use</Text>
                        <Ionicons name="open-outline" size={16} color="#444" />
                    </Pressable>
                </View>

                <View style={styles.disclaimerContainer}>
                    <Ionicons name="warning-outline" size={14} color="#555" />
                    <Text style={styles.disclaimerText}>
                        This app is not officially affiliated with Project Gutenberg.
                        We simply provide a gateway to their incredible library of public domain works.
                    </Text>
                </View>

            </ScrollView>
        </View>
    );
};

export default Gutenberg;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#050505",
        paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0
    },
    scrollContent: { paddingBottom: 40 },

    heroCard: {
        alignItems: 'center',
        paddingVertical: 32,
        backgroundColor: '#0A0A0A',
        borderBottomWidth: 1,
        borderBottomColor: '#1A1A1A',
        marginBottom: 20
    },
    iconCircle: {
        width: 70,
        height: 70,
        borderRadius: 35,
        backgroundColor: '#121212',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#6C63FF30',
        marginBottom: 16
    },
    heroTitle: { color: 'white', fontSize: 24, fontWeight: '800' },
    heroSubtitle: { color: '#6C63FF', fontSize: 14, fontWeight: '600', marginTop: 4, letterSpacing: 0.5 },

    sectionHeader: { color: "#444", fontSize: 12, fontWeight: "800", marginLeft: 24, marginBottom: 10, textTransform: 'uppercase' },
    card: {
        backgroundColor: "#121212",
        marginHorizontal: 16,
        marginBottom: 24,
        padding: 20,
        borderRadius: 24,
        borderWidth: 1,
        borderColor: "#1A1A1A",
    },
    descriptionText: { color: "#AAA", fontSize: 14, lineHeight: 22 },
    legalRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8, gap: 10 },
    legalTitle: { color: '#EEE', fontSize: 16, fontWeight: '700' },
    linkText: { color: '#6C63FF', fontWeight: '600' },

    linkGroup: {
        backgroundColor: "#121212",
        marginHorizontal: 16,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: "#1A1A1A",
        overflow: 'hidden'
    },
    linkItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
    },
    linkItemText: { flex: 1, color: '#EEE', fontSize: 15, fontWeight: '600', marginLeft: 12 },
    divider: { height: 1, backgroundColor: "#1A1A1A", marginHorizontal: 16 },

    disclaimerContainer: {
        padding: 24,
        flexDirection: 'row',
        gap: 8,
    },
    disclaimerText: { color: '#444', fontSize: 12, lineHeight: 18, flex: 1, fontStyle: 'italic' }
});
