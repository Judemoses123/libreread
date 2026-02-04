import { Modal, Pressable, StyleSheet, Text, View, Image } from "react-native";
import { useDispatch, useSelector } from "react-redux";
import { Ionicons } from "@expo/vector-icons";
import { GoogleSignin } from "@react-native-google-signin/google-signin";
import * as SecureStore from "expo-secure-store"; // 1. Import SecureStore
import { authLogout } from "@/store/reducers/authSlice";
import { setAuthToken } from "@/services/api"; // 2. Import your helper

const ProfileModal = ({ visible, onClose }) => {
    const dispatch = useDispatch();
    const user = useSelector((state: any) => state.auth.user);

    const handleLogout = async () => {
        try {
            // Clear persistent storage
            await SecureStore.deleteItemAsync("accessToken");

            // Clear Axios/API common headers
            setAuthToken(null);

            // Google Sign-out logic
            const isSignedIn = await GoogleSignin?.isSignedIn();
            if (isSignedIn) {
                await GoogleSignin.signOut();
            }
        } catch (err) {
            console.warn("Signout cleanup failed", err);
        } finally {
            // Reset Redux state and close modal
            dispatch(authLogout());
            onClose();
        }
    };

    if (!user) return null;

    return (
        <Modal transparent animationType="slide" visible={visible} onRequestClose={onClose}>
            <View style={styles.overlay}>
                <View style={styles.card}>
                    <Pressable onPress={onClose} style={styles.close}>
                        <Ionicons name="close" size={22} style={styles.closeIcon} />
                    </Pressable>

                    {user.avatar ? <Image source={{ uri: user.avatar }} style={styles.avatar} />
                        : <View style={styles.avatar}>
                            <Ionicons name="person-circle" size={72} color="#666" />
                        </View>
                    }
                    <Text style={styles.name}>{user.name}</Text>
                    <Text style={styles.email}>{user.email}</Text>

                    <Pressable style={styles.logout} onPress={handleLogout}>
                        <Text style={{ color: "white", fontWeight: "600" }}>
                            Logout
                        </Text>
                    </Pressable>
                </View>
            </View>
        </Modal>
    );
};

export default ProfileModal;


const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: "#000000aa",
        justifyContent: "center",
        alignItems: "center",
    },
    card: {
        backgroundColor: "#111",
        padding: 20,
        borderRadius: 12,
        width: "85%",
        alignItems: "center",
    },
    close: {
        alignSelf: "flex-end",
    },
    closeIcon: {
        color: "white",
    },
    avatar: {
        width: 72,
        height: 72,
        borderRadius: 36,
        marginVertical: 12,
        backgroundColor: "#333",
    },
    name: {
        fontSize: 18,
        fontWeight: "600",
        color: "white",
    },
    email: {
        color: "#aaa",
        marginBottom: 20,
    },
    logout: {
        backgroundColor: "#c0392b",
        paddingHorizontal: 20,
        paddingVertical: 10,
        borderRadius: 8,
    },
});
