import Header from "@/components/Header";
import LoginModal from "@/components/LoginModal";
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useEffect, useState } from "react";
import {
    Modal,
    Platform,
    Pressable,
    StatusBar,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";
import { useSelector } from "react-redux";

const Saved = () => {

    

    return (
        <View style={styles.container}>
            <Header location="Saved" showBack={false}/>
            <View>
                <Text style={{ color: "white" }}>Saved</Text>
            </View>
            <LoginModal />
        </View>
    );
};

export default Saved;


const styles = StyleSheet.create({
    container: {
        flex: 1,
        paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
        backgroundColor: '#0A0A0A',
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.6)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalContent: {
        width: '80%',
        padding: 20,
        backgroundColor: 'white',
        borderRadius: 12,
        alignItems: 'center',
    },
    form: {
        width: '100%',
        marginTop: 20,
    },
    input: {
        borderWidth: 1,
        borderColor: '#ccc',
        borderRadius: 8,
        padding: 10,
        marginBottom: 10,
        width: '100%',
    },
    loginBtn: {
        backgroundColor: '#007AFF',
        color: 'white',
        padding: 10,
        borderRadius: 8,
        textAlign: 'center',
    },
});
