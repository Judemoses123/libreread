import React, { useState } from "react";
import {
    View, Text, StyleSheet, Modal, TextInput,
    Pressable, KeyboardAvoidingView, Platform,
    ActivityIndicator, Alert, TouchableWithoutFeedback, Keyboard, ScrollView
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { api } from "@/services/api";

interface ReportBugModalProps {
    visible: boolean;
    onClose: () => void;
}

const ReportBugModal = ({ visible, onClose }: ReportBugModalProps) => {
    const [type, setType] = useState("Technical");
    const [description, setDescription] = useState("");
    const [submitting, setSubmitting] = useState(false);

    const categories = ["Technical", "Reader", "Community", "Other"];

    const handleSubmit = async () => {
        if (!description.trim()) {
            Alert.alert("Wait", "Please describe the issue so we can fix it.");
            return;
        }

        setSubmitting(true);
        try {
            const payload = {
                type,
                description,
                metadata: {
                    platform: Platform.OS,
                    version: Platform.Version,
                    timestamp: new Date().toISOString(),
                }
            };

            await api.post("/support/report-bug", payload);

            Alert.alert("Thank you", "Your report has been sent.");
            setDescription("");
            onClose();
        } catch (error) {
            Alert.alert("Error", "Could not send report. Please check your connection.");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Modal 
            visible={visible} 
            animationType="slide" 
            transparent={true}
            onRequestClose={onClose}
        >
            <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
                <KeyboardAvoidingView
                    behavior={Platform.OS === "ios" ? "padding" : undefined}
                    style={styles.overlay}
                >
                    <View style={styles.modalContainer}>
                        <View style={styles.pullBar} />

                        <ScrollView 
                            bounces={false} 
                            showsVerticalScrollIndicator={false}
                            keyboardShouldPersistTaps="handled"
                        >
                            <View style={styles.header}>
                                <Pressable onPress={onClose} hitSlop={15}>
                                    <Ionicons name="close" size={24} color="#555" />
                                </Pressable>
                                <Text style={styles.headerTitle}>Report a Bug</Text>
                                <View style={{ width: 24 }} />
                            </View>

                            <Text style={styles.label}>Category</Text>
                            <View style={styles.categoryRow}>
                                {categories.map((cat) => (
                                    <Pressable
                                        key={cat}
                                        style={[styles.catBadge, type === cat && styles.catBadgeActive]}
                                        onPress={() => setType(cat)}
                                    >
                                        <Text style={[styles.catText, type === cat && styles.catTextActive]}>
                                            {cat}
                                        </Text>
                                    </Pressable>
                                ))}
                            </View>

                            <Text style={styles.label}>Description</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="Describe the issue..."
                                placeholderTextColor="#444"
                                multiline
                                textAlignVertical="top"
                                value={description}
                                onChangeText={setDescription}
                                blurOnSubmit={false}
                            />

                            <Pressable
                                style={[styles.submitBtn, submitting && { opacity: 0.7 }]}
                                onPress={handleSubmit}
                                disabled={submitting}
                            >
                                {submitting ? (
                                    <ActivityIndicator color="white" size="small" />
                                ) : (
                                    <>
                                        <Text style={styles.submitBtnText}>Send Report</Text>
                                        <Ionicons name="paper-plane" size={18} color="white" style={{ marginLeft: 8 }} />
                                    </>
                                )}
                            </Pressable>
                        </ScrollView>
                    </View>
                </KeyboardAvoidingView>
            </TouchableWithoutFeedback>
        </Modal>
    );
};

export default ReportBugModal;

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: "rgba(0,0,0,0.85)",
        justifyContent: "flex-end",
    },
    modalContainer: {
        backgroundColor: "#121212",
        borderTopLeftRadius: 32,
        borderTopRightRadius: 32,
        paddingHorizontal: 24,
        paddingTop: 12,
        paddingBottom: Platform.OS === 'ios' ? 40 : 24,
        maxHeight: '85%',
        borderWidth: 1,
        borderColor: "#1A1A1A",
    },
    pullBar: {
        width: 40,
        height: 4,
        backgroundColor: "#333",
        borderRadius: 2,
        alignSelf: 'center',
        marginBottom: 20
    },
    header: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 24,
    },
    headerTitle: { color: "white", fontSize: 18, fontWeight: "700" },
    label: { color: "#6C63FF", fontSize: 12, fontWeight: "800", marginBottom: 12, textTransform: 'uppercase', letterSpacing: 1 },

    categoryRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 24 },
    catBadge: {
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 12,
        backgroundColor: "#1A1A1A",
        borderWidth: 1,
        borderColor: "#222",
    },
    catBadgeActive: { backgroundColor: "#6C63FF15", borderColor: "#6C63FF" },
    catText: { color: "#666", fontSize: 14, fontWeight: "600" },
    catTextActive: { color: "#6C63FF" },

    input: {
        backgroundColor: "#0A0A0A",
        borderRadius: 20,
        padding: 16,
        color: "white",
        fontSize: 15,
        minHeight: 120,
        borderWidth: 1,
        borderColor: "#1A1A1A",
        marginBottom: 24,
    },
    submitBtn: {
        backgroundColor: "#6C63FF",
        height: 56,
        borderRadius: 18,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        marginBottom: 10
    },
    submitBtnText: { color: "white", fontWeight: "700", fontSize: 16 },
});
