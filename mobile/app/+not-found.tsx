import { Link, Stack } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

export default function NotFoundScreen() {
    return (
        <>
            <Stack.Screen options={{ title: "Not found" }} />
            <View style={styles.container}>
                <Text style={styles.title}>This page doesn't exist.</Text>
                <Link href="/" style={styles.link}>
                    Back to home
                </Link>
            </View>
        </>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        padding: 20,
        backgroundColor: "#0A0A0A",
    },
    title: {
        color: "#FFFFFF",
        fontSize: 20,
        fontWeight: "700",
    },
    link: {
        marginTop: 15,
        paddingVertical: 15,
        color: "#6C63FF",
        fontSize: 16,
    },
});
