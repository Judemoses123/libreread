import React, { useState } from "react";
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
    KeyboardAvoidingView,
    Platform,
    TouchableOpacity,
} from "react-native";
import { BlurView } from "expo-blur";
import { Ionicons } from "@expo/vector-icons";
import { useDispatch, useSelector } from "react-redux";
import { GoogleSignin } from "@react-native-google-signin/google-signin";
import * as SecureStore from "expo-secure-store";
import { api, setAuthToken } from "@/services/api";
import { authSuccess } from "@/store/reducers/authSlice";
import MaskedView from '@react-native-masked-view/masked-view';

GoogleSignin.configure({
    webClientId: "269255808196-1rlro6im8i940udtp0arrpile1j7eocv.apps.googleusercontent.com",
    offlineAccess: true,
});

const LoginModal = ({ visible, onClose }) => {
    const dispatch = useDispatch();
    const isLoggedIn = useSelector((state: any) => state.auth?.isAuthenticated);

    const [loading, setLoading] = useState(false);
    const [isSignup, setIsSignup] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const [formData, setFormData] = useState({
        name: "",
        email: "",
        password: "",
    });

    const updateForm = (key, value) => setFormData(prev => ({ ...prev, [key]: value }));

    const handleAuthResponse = async (data) => {
        const { accessToken, user } = data;

        // Save everything for the next offline boot
        await Promise.all([
            SecureStore.setItemAsync("accessToken", accessToken),
            SecureStore.setItemAsync("userProfile", JSON.stringify(user))
        ]);

        setAuthToken(accessToken);
        dispatch(authSuccess({ accessToken, user }));
        onClose();
    };

    const handlePasswordAuth = async () => {
        if (!formData.email || !formData.password) return Alert.alert("Required", "Please fill in all fields");
        setLoading(true);
        try {
            const endpoint = isSignup ? "/auth/signup" : "/auth/login";
            const res = await api.post(endpoint, {
                ...formData,
                name: isSignup ? formData.name : undefined,
            });
            await handleAuthResponse(res.data);
        } catch (err: any) {
            Alert.alert("Error", err.response?.data?.message || "Authentication failed");
        } finally {
            setLoading(false);
        }
    };

    const handleGoogleLogin = async () => {
        setLoading(true);
        try {
            await GoogleSignin.hasPlayServices();
            const result = await GoogleSignin.signIn();
            const idToken = result?.data?.idToken;
            if (!idToken) throw new Error("Google Sign-In was cancelled");

            const res = await api.post("/auth/google", { idToken });
            await handleAuthResponse(res.data);
        } catch (err: any) {
            if (err.code !== "SIGN_IN_CANCELLED") {
                Alert.alert("Google Login Error", err.message);
            }
        } finally {
            setLoading(false);
        }
    };

    if (isLoggedIn) return null;

    return (
        <Modal visible={visible} transparent animationType="slide">
            <StatusBar barStyle="light-content" />
            <KeyboardAvoidingView
                behavior={Platform.OS === "ios" ? "padding" : "height"}
                style={styles.modalOverlay}
            >
                <BlurView intensity={40} tint="dark" style={StyleSheet.absoluteFill}>
                    <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
                </BlurView>

                <View style={styles.modalContent}>
                    <View style={styles.dragHandle} />

                    <View style={styles.header}>
                        <Text style={styles.title}>{isSignup ? "Join the Library" : "Welcome Back"}</Text>
                        <Text style={styles.subtitle}>
                            {isSignup ? "Create an account to save your progress" : "Sign in to continue your reading journey"}
                        </Text>
                    </View>

                    <View style={styles.form}>
                        {isSignup && (
                            <View style={styles.inputWrapper}>
                                <Ionicons name="person-outline" size={18} color="#555" style={styles.inputIcon} />
                                <TextInput
                                    placeholder="Full Name"
                                    placeholderTextColor="#555"
                                    style={styles.input}
                                    value={formData.name}
                                    onChangeText={(v) => updateForm("name", v)}
                                />
                            </View>
                        )}

                        <View style={styles.inputWrapper}>
                            <Ionicons name="mail-outline" size={18} color="#555" style={styles.inputIcon} />
                            <TextInput
                                placeholder="Email Address"
                                placeholderTextColor="#555"
                                style={styles.input}
                                value={formData.email}
                                onChangeText={(v) => updateForm("email", v)}
                                autoCapitalize="none"
                                keyboardType="email-address"
                            />
                        </View>

                        <View style={styles.inputWrapper}>
                            <Ionicons name="lock-closed-outline" size={18} color="#555" style={styles.inputIcon} />
                            <TextInput
                                placeholder="Password"
                                placeholderTextColor="#555"
                                secureTextEntry={!showPassword}
                                style={styles.input}
                                value={formData.password}
                                onChangeText={(v) => updateForm("password", v)}
                            />
                            <Pressable onPress={() => setShowPassword(!showPassword)}>
                                <Ionicons name={showPassword ? "eye-off-outline" : "eye-outline"} size={18} color="#555" />
                            </Pressable>
                        </View>

                        <TouchableOpacity
                            style={[styles.primaryBtn, loading && styles.btnDisabled]}
                            onPress={handlePasswordAuth}
                            disabled={loading}
                        >
                            {loading ? <ActivityIndicator color="#FFF" /> : (
                                <Text style={styles.primaryBtnText}>{isSignup ? "Create Account" : "Sign In"}</Text>
                            )}
                        </TouchableOpacity>

                        <View style={styles.dividerContainer}>
                            <View style={styles.dividerLine} />
                            <Text style={styles.dividerText}>OR</Text>
                            <View style={styles.dividerLine} />
                        </View>

                        <TouchableOpacity
                            style={styles.googleBtn}
                            onPress={handleGoogleLogin}
                            disabled={loading}
                        >
                            <GoogleIcon />
                            <Text style={styles.googleBtnText}>Continue with Google</Text>
                        </TouchableOpacity>

                        <Pressable onPress={() => setIsSignup(!isSignup)} style={styles.toggleBtn}>
                            <Text style={styles.toggleText}>
                                {isSignup ? "Already a reader? " : "New here? "}
                                <Text style={styles.toggleTextAction}>{isSignup ? "Log In" : "Get Started"}</Text>
                            </Text>
                        </Pressable>
                    </View>
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
};

export default LoginModal;

const styles = StyleSheet.create({
    modalOverlay: {
        flex: 1,
        justifyContent: "flex-end",
    },
    modalContent: {
        backgroundColor: "#0F0F0F", // Deep dark background
        borderTopLeftRadius: 36,
        borderTopRightRadius: 36,
        padding: 24,
        paddingBottom: Platform.OS === "ios" ? 45 : 30,
        alignItems: "center",
        borderWidth: 1,
        borderColor: "#1A1A1A",
    },
    dragHandle: {
        width: 36,
        height: 4,
        backgroundColor: "#333",
        borderRadius: 2,
        marginBottom: 24,
    },
    header: {
        alignItems: "center",
        marginBottom: 32,
    },
    title: {
        fontSize: 28,
        fontWeight: "800",
        color: "#FFF",
        letterSpacing: -0.5,
    },
    subtitle: {
        fontSize: 14,
        color: "#666",
        marginTop: 6,
        textAlign: "center",
        lineHeight: 20,
    },
    form: {
        width: "100%",
    },
    inputWrapper: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#161616", // Subtle input elevation
        borderRadius: 18,
        paddingHorizontal: 16,
        height: 60,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: "#222",
    },
    inputIcon: {
        marginRight: 12,
    },
    input: {
        flex: 1,
        fontSize: 16,
        color: "#FFF",
        fontWeight: "500",
    },
    primaryBtn: {
        backgroundColor: "#6C63FF",
        height: 60,
        borderRadius: 18,
        justifyContent: "center",
        alignItems: "center",
        marginTop: 8,
    },
    btnDisabled: {
        opacity: 0.6,
    },
    primaryBtnText: {
        color: "#FFF",
        fontSize: 16,
        fontWeight: "700",
    },
    dividerContainer: {
        flexDirection: "row",
        alignItems: "center",
        marginVertical: 24,
    },
    dividerLine: {
        flex: 1,
        height: 1,
        backgroundColor: "#1E1E1E",
    },
    dividerText: {
        marginHorizontal: 16,
        color: "#444",
        fontSize: 11,
        fontWeight: "800",
    },
    googleBtn: {
        flexDirection: "row",
        backgroundColor: "#FFF",
        height: 60,
        borderRadius: 18,
        justifyContent: "center",
        alignItems: "center",
    },
    googleBtnText: {
        color: "#000",
        fontSize: 15,
        fontWeight: "700",
    },
    toggleBtn: {
        marginTop: 28,
        alignItems: "center",
    },
    toggleText: {
        fontSize: 14,
        color: "#666",
    },
    toggleTextAction: {
        color: "#6C63FF",
        fontWeight: "700",
    },
});


const GoogleIcon = () => (
    <View style={{ width: 20, height: 20, marginRight: 12 }}>
        <MaskedView
            style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap' }}
            maskElement={
                <View style={{ flex: 1, backgroundColor: 'transparent', justifyContent: 'center', alignItems: 'center' }}>
                    <Text style={{ fontSize: 18, fontWeight: '900', color: 'black' }}>G</Text>
                </View>
            }
        >
            {/* The background colors visible through the "G" */}
            <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap' }}>
                <View style={{ width: 10, height: 10, backgroundColor: '#EA4335' }} />
                <View style={{ width: 10, height: 10, backgroundColor: '#4285F4' }} />
                <View style={{ width: 10, height: 10, backgroundColor: '#FBBC05' }} />
                <View style={{ width: 10, height: 10, backgroundColor: '#34A853' }} />
            </View>
        </MaskedView>
    </View>
);