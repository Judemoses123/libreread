import React, { useState } from "react";
import {
    Image,
    Pressable,
    StyleSheet,
    Text,
    View,
    Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSelector } from "react-redux";
import { router } from "expo-router";

import MenuModal from "./MenuModal";
import LoginModal from "./LoginModal";
import ProfileModal from "./ProfileModal";

interface HeaderProps {
    location?: string; // Changed from 'title' to 'location' to match your usage
    showBack?: boolean;
}

const Header = ({ location = "Home", showBack = false }: HeaderProps) => {
    const user = useSelector((state: any) => state.auth.user);

    const [menuOpen, setMenuOpen] = useState(false);
    const [loginOpen, setLoginOpen] = useState(false);
    const [profileOpen, setProfileOpen] = useState(false);

    const handleProfilePress = () => {
        if (user) setProfileOpen(true);
        else setLoginOpen(true);
    };

    const handleLeftPress = () => {
        if (showBack) {
            router.back();
        } else {
            setMenuOpen(true);
        }
    };

    return (
        <>
            <View style={styles.container}>
                {/* LEFT: Back or Menu */}
                <View style={styles.leftSection}>
                    <Pressable
                        onPress={handleLeftPress}
                        style={({ pressed }) => [
                            styles.iconBtn,
                            pressed && styles.pressed
                        ]}
                    >
                        <Ionicons
                            name={showBack ? "chevron-back" : "grid-outline"}
                            size={showBack ? 28 : 22}
                            color="white"
                        />
                    </Pressable>
                    <Text style={styles.locationText}>{location}</Text>
                </View>

                {/* RIGHT: Profile/Login */}
                <Pressable
                    onPress={handleProfilePress}
                    style={({ pressed }) => [
                        styles.profileContainer,
                        pressed && styles.pressed
                    ]}
                >
                    {user?.avatar ? (
                        <Image source={{ uri: user.avatar }} style={styles.avatar} />
                    ) : (
                        <View style={styles.avatarFallback}>
                            <Ionicons
                                name={user ? "person" : "person-add-outline"}
                                size={16}
                                color={user ? "white" : "#6C63FF"}
                            />
                        </View>
                    )}
                </Pressable>
            </View>

            {/* MODALS */}
            <MenuModal
                visible={menuOpen}
                onClose={() => setMenuOpen(false)}
                onLogin={() => {
                    setMenuOpen(false);
                    setLoginOpen(true);
                }}
                onProfile={() => {
                    setMenuOpen(false);
                    setProfileOpen(true);
                }}
            />

            <LoginModal
                visible={loginOpen}
                onClose={() => setLoginOpen(false)}
            />

            <ProfileModal
                visible={profileOpen}
                onClose={() => setProfileOpen(false)}
            />
        </>
    );
};

export default Header;

const styles = StyleSheet.create({
    container: {
        width: "100%",
        height: 56,
        paddingHorizontal: 16,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        backgroundColor: "#050505",
    },
    leftSection: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
    },
    iconBtn: {
        width: 40,
        height: 40,
        borderRadius: 12,
        backgroundColor: "#111",
        alignItems: "center",
        justifyContent: "center",
        borderWidth: 1,
        borderColor: "#1E1E1E",
    },
    locationText: {
        fontSize: 18,
        fontWeight: "700",
        color: "#FFFFFF",
        marginLeft: 4,
    },
    profileContainer: {
        padding: 2,
    },
    avatar: {
        width: 36,
        height: 36,
        borderRadius: 18,
        borderWidth: 1.5,
        borderColor: "#6C63FF",
    },
    avatarFallback: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: "#111",
        alignItems: "center",
        justifyContent: "center",
        borderWidth: 1,
        borderColor: "#1E1E1E",
    },
    pressed: {
        opacity: 0.7,
        transform: [{ scale: 0.95 }],
    },
});