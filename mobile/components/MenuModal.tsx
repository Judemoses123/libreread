import React from "react";
import { Modal, Pressable, StyleSheet, Text, View, ScrollView } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSelector, useDispatch } from "react-redux";
import { router } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { setAuthToken } from "@/services/api";
import { GoogleSignin } from "@react-native-google-signin/google-signin";
import { authLogout } from "@/store/reducers/authSlice";

const MenuModal = ({ visible, onClose, onLogin, onProfile }) => {
    const { user, isAuthenticated } = useSelector((state: any) => state.auth);
    const dispatch = useDispatch();

    const navigateTo = (path: string) => {
        onClose();
        router.push(path);
    };

    const handleLogout = async () => {
        try {
            await Promise.all([
                SecureStore.deleteItemAsync("accessToken"),
                SecureStore.deleteItemAsync("userProfile"),
            ]);

            setAuthToken(null);

            const isSignedIn = await GoogleSignin?.isSignedIn();
            if (isSignedIn) {
                await GoogleSignin.signOut();
            }
        } catch (err) {
            console.warn("Signout cleanup failed", err);
        } finally {
            dispatch(authLogout());
            onClose();
        }
    };

    return (
        <Modal transparent animationType="slide" visible={visible} onRequestClose={onClose}>
            <Pressable style={styles.overlay} onPress={onClose}>
                <View style={styles.sheet} onStartShouldSetResponder={() => true}>
                    <View style={styles.handle} />

                    <ScrollView showsVerticalScrollIndicator={false}>
                        <Text style={styles.heading}>Navigation</Text>

                        <View style={styles.section}>
                            <MenuItem
                                icon="home-outline"
                                label="Home"
                                onPress={() => navigateTo("/")}
                            />
                            <MenuItem
                                icon="book-outline"
                                label="My Library"
                                onPress={() => navigateTo("/saved")}
                            />
                            <MenuItem
                                icon="compass-outline"
                                label="Explore"
                                onPress={() => navigateTo("/explore")}
                            />
                            <MenuItem icon="people" label="Community" onPress={() => navigateTo("/community")} />
                        </View>

                        <Text style={styles.heading}>Account</Text>
                        <View style={styles.section}>
                            {isAuthenticated ? (
                                <>
                                    <MenuItem
                                        icon="person-outline"
                                        label="Profile Settings"
                                        onPress={onProfile}
                                    />
                                    <MenuItem
                                        icon="stats-chart-outline"
                                        label="Reading Insights"
                                        onPress={() => navigateTo("/stats")}
                                    />
                                    <MenuItem
                                        icon="log-out-outline"
                                        label="Sign Out"
                                        onPress={handleLogout}
                                        danger
                                    />
                                </>
                            ) : (
                                <MenuItem
                                    icon="log-in-outline"
                                    label="Login / Register"
                                    onPress={onLogin}
                                    highlight
                                />
                            )}
                        </View>

                        <Text style={styles.heading}>Support</Text>
                        <View style={styles.section}>
                            <MenuItem icon="help-circle-outline" label="Help Center" onPress={() => { navigateTo("(stack)/HelpCenter") }} />
                            <MenuItem icon="information-circle-outline" label="About Gutenberg" onPress={() => { navigateTo("(stack)/Gutenberg") }} />
                        </View>
                    </ScrollView>
                </View>
            </Pressable>
        </Modal>
    );
};

const MenuItem = ({ icon, label, onPress, danger = false, highlight = false }) => (
    <Pressable
        style={({ pressed }) => [styles.item, pressed && styles.itemPressed]}
        onPress={onPress}
    >
        <View style={[styles.iconBox, highlight && styles.highlightBox]}>
            <Ionicons
                name={icon}
                size={20}
                color={danger ? "#FF453A" : highlight ? "#6C63FF" : "#AAA"}
            />
        </View>
        <Text style={[styles.itemText, danger && { color: "#FF453A" }]}>{label}</Text>
        <Ionicons name="chevron-forward" size={16} color="#333" style={styles.arrow} />
    </Pressable>
);

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: "rgba(0,0,0,0.7)",
        justifyContent: "flex-end",
    },
    sheet: {
        backgroundColor: "#0F0F0F",
        paddingHorizontal: 20,
        paddingBottom: 40,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        maxHeight: "80%",
        borderWidth: 1,
        borderColor: "#1E1E1E",
    },
    handle: {
        width: 40,
        height: 4,
        backgroundColor: "#333",
        borderRadius: 2,
        alignSelf: "center",
        marginVertical: 12,
    },
    heading: {
        fontSize: 12,
        fontWeight: "800",
        color: "#444",
        textTransform: "uppercase",
        letterSpacing: 1,
        marginTop: 20,
        marginBottom: 10,
        marginLeft: 4,
    },
    section: {
        backgroundColor: "#161616",
        borderRadius: 16,
        overflow: "hidden",
        marginBottom: 8,
    },
    item: {
        flexDirection: "row",
        alignItems: "center",
        paddingVertical: 14,
        paddingHorizontal: 16,
        borderBottomWidth: 1,
        borderBottomColor: "#1F1F1F",
    },
    itemPressed: {
        backgroundColor: "#1F1F1F",
    },
    iconBox: {
        width: 32,
        height: 32,
        borderRadius: 8,
        backgroundColor: "#1F1F1F",
        justifyContent: "center",
        alignItems: "center",
        marginRight: 12,
    },
    highlightBox: {
        backgroundColor: "rgba(108, 99, 255, 0.1)",
    },
    itemText: {
        fontSize: 16,
        color: "#EEE",
        fontWeight: "500",
        flex: 1,
    },
    arrow: {
        marginLeft: "auto",
    },
});

export default MenuModal;
