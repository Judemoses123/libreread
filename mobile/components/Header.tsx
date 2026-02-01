import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Image, Pressable, StyleSheet, Text, View } from "react-native"

const Header = ({ location, showBack }) => {
    return (
        <View style={style.container}>
            <View style={{ flexDirection: 'row', gap: 8 }}>
                {showBack && <Pressable onPress={() => router.back()} style={{ padding: 4 }}>
                    <Ionicons name="chevron-back" size={24} color="white" />
                </Pressable>}
                <Text style={style.heading}>{location}</Text>
            </View>
            <View style={style.profilePicture}>
                <Image source={{ uri: 'https://judemoses.vercel.app/_next/static/media/portrait.1dd81372.jpg' }} style={style.profilePictureImage}></Image>
            </View>
        </View>
    )
}

export default Header;

const style = StyleSheet.create({
    container: {
        width: '100%',
        padding: 16,
        borderBottomColor:'#00000082',
        borderBottomWidth: 1,
        flexDirection: 'row',
        justifyContent: 'space-between'
    },
    heading: {
        fontWeight: 'semibold',
        color: 'white',
        fontSize: 22
    },
    profilePicture: {
        width: 30,
        height: 30,
        borderRadius: '100%',
        overflow: "hidden"
    },
    profilePictureImage: {
        width: '100%',
        height: '100%',
        objectFit: 'cover'
    }
})