import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import {
    Modal,
    Pressable,
    StatusBar,
    StyleSheet,
    Text,
    TextInput,
    View,
    ActivityIndicator,
    Alert,
} from "react-native";
import { router, useFocusEffect } from "expo-router";
import { useSelector } from "react-redux";
import {
    GoogleSignin,
} from "@react-native-google-signin/google-signin";
import * as Application from "expo-application";

console.log(Application.applicationId);


// 🔐 Configure ONCE (outside component is fine too)
GoogleSignin.configure({
    webClientId:
        "269255808196-a0gnfskbjkcvsfmsg1t15ke9jfgpu4gb.apps.googleusercontent.com",
    offlineAccess: false,
});

const LoginModal = () => {
    const isLoggedIn = useSelector((state) => state.auth.isLoggedIn);
    const [showModal, setShowModal] = useState(false);
    const [loading, setLoading] = useState(false);

    const [phone, setPhone] = useState("");
    const [password, setPassword] = useState("");

    const handleGoogleLogin = async () => {
        try {
            setLoading(true);

            await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });

            const userInfo = await GoogleSignin.signIn();

            const idToken = userInfo.idToken;

            if (!idToken) {
                throw new Error("No ID token returned from Google");
            }

            // 👉 SEND THIS TO YOUR BACKEND
            // POST /auth/google
            console.log("Google ID Token:", idToken.substring(0, 25), "...");

            /*
            await api.post("/auth/google", {
              idToken,
            });
            */

            Alert.alert("Login Success", "Logged in with Google");
            router.replace("/");
        } catch (err: any) {
            console.error("Google Sign-In Error:", err);
            Alert.alert(
                "Login Error",
                err.message || "Failed to login with Google"
            );
        } finally {
            setLoading(false);
        }
    };

    const handleCloseModal = () => {
        router.replace("/");
    };

    useFocusEffect(() => {
        if (!isLoggedIn) setShowModal(true);
        else setShowModal(false);
    });

    return (
        <Modal visible={!isLoggedIn && showModal} transparent animationType="fade">
            <StatusBar barStyle="light-content" />
            <Pressable style={styles.modalOverlay} onPress={handleCloseModal}>
                <Pressable
                    style={styles.modalContent}
                    onPress={(e) => e.stopPropagation()}
                >
                    <View style={{ alignItems: "center", width: "100%" }}>
                        <Text style={styles.title}>Login</Text>
                        <Pressable style={styles.closeBtn} onPress={handleCloseModal}>
                            <Ionicons name="close" size={28} color="#555" />
                        </Pressable>
                    </View>

                    <View style={styles.form}>
                        <TextInput
                            placeholder="Phone Number"
                            style={styles.input}
                            value={phone}
                            onChangeText={setPhone}
                            keyboardType="phone-pad"
                        />

                        <TextInput
                            placeholder="Password"
                            secureTextEntry
                            style={styles.input}
                            value={password}
                            onChangeText={setPassword}
                        />

                        <Pressable
                            onPress={() =>
                                Alert.alert("Login", "Email/password not wired yet")
                            }
                        >
                            <Text style={styles.loginBtn}>Login</Text>
                        </Pressable>

                        <View style={{ marginVertical: 20 }}>
                            <Text style={styles.orText}>or</Text>

                            <Pressable
                                disabled={loading}
                                onPress={handleGoogleLogin}
                                style={styles.oauthBtn}
                            >
                                {loading ? (
                                    <ActivityIndicator color="white" />
                                ) : (
                                    <Text style={styles.oauthText}>Login with Google</Text>
                                )}
                            </Pressable>
                        </View>
                    </View>
                </Pressable>
            </Pressable>
        </Modal>
    );
};

export default LoginModal;


const styles = StyleSheet.create({
    modalOverlay: {
        flex: 1,
        backgroundColor: "rgba(0,0,0,0.7)",
        justifyContent: "center",
        alignItems: "center",
    },
    modalContent: {
        width: "85%",
        maxWidth: 400,
        padding: 25,
        backgroundColor: "white",
        borderRadius: 15,
        alignItems: "center",
        elevation: 10,
    },
    title: {
        fontSize: 24,
        fontWeight: "500",
        color: "#333",
    },
    closeBtn: {
        position: "absolute",
        right: 0,
        top: 0,
    },
    form: {
        width: "100%",
        marginTop: 25,
    },
    input: {
        borderWidth: 1,
        borderColor: "#ddd",
        borderRadius: 10,
        padding: 12,
        marginBottom: 15,
        fontSize: 16,
        backgroundColor: "#f9f9f9",
    },
    loginBtn: {
        backgroundColor: "#007AFF",
        color: "white",
        padding: 14,
        borderRadius: 10,
        textAlign: "center",
        fontSize: 18,
        fontWeight: "600",
        marginTop: 10,
    },
    orText: {
        textAlign: "center",
        marginBottom: 12,
        color: "#666",
        fontSize: 16,
    },
    oauthBtn: {
        backgroundColor: "#DB4437",
        padding: 14,
        borderRadius: 10,
        alignItems: "center",
    },
    oauthText: {
        color: "white",
        fontSize: 16,
        fontWeight: "500",
    },
});
