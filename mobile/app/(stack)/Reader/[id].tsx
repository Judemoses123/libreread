import EPUBReader from "@/components/EPUBReader";
import Header from "@/components/Header"
import api from "@/services/api";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Platform, Pressable, StatusBar, StyleSheet, Text, View } from "react-native";

const Reader = () => {
    const { id } = useLocalSearchParams();
    const [book, setBook] = useState(null);

    const getBook = async () => {
        const response = await api.get(`/books/${id}`);
        if (response && response.status === 200) {
            // console.log("RESPONSE", response.data)
            setBook(response.data);
        } else {
            console.log("Something went wrong!");
        }
    };

    useEffect(() => {
        // console.log(id)
        if (id) {
            getBook();
        }
    }, []);

    return (
        <View style={styles.container}>
            <View style={{ width: '100%', padding: 8, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Pressable onPress={() => router.back()} style={{ padding: 4 }}>
                    <Ionicons name="chevron-back" size={24} color="white" />
                </Pressable>
                <View style={{ flexGrow: 1, flexShrink: 1 }}>
                    <Text
                        numberOfLines={1}
                        ellipsizeMode="tail"
                        style={{ color: 'white', fontSize: 16 }}
                    >
                        {book?.title || "Loading..."}
                    </Text>
                </View>

                <Pressable style={{ padding: 4 }}>
                    <Ionicons name="search" size={24} color="white" />
                </Pressable>
                <Pressable style={{ padding: 4 }}>
                    <Ionicons name="settings-sharp" size={24} color="white" />
                </Pressable>
            </View>
            {book?.formats["text/html"] && (
                <EPUBReader uri={book.formats["text/html"]} />
            )}

        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        paddingTop: Platform.OS === "android" ? StatusBar.currentHeight : 0,
        backgroundColor: "#0A0A0A",
    },
});

export default Reader;
