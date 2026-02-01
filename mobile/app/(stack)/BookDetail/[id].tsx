import Header from "@/components/Header"
import api from "@/services/api";
import { FontAwesome5 } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Image, Platform, Pressable, ScrollView, StatusBar, StyleSheet, Text, TouchableOpacity, View } from "react-native"

const BookDetail = () => {
  const { id } = useLocalSearchParams();
  const [book, setBook] = useState(null);

  const [summaryExpanded, setSummaryExpanded] = useState(false);

  const getBook = async () => {
    const response = await api.get(`/books/${id}`);
    if (response && response.status == 200) {
      setBook(response.data)
    }
    else {
      console.log("Something went wrong!")
    }
  }

  useEffect(() => {
    if (id) {
      getBook();
    }
  }, [])


  return (
    <ScrollView style={{
      flex: 1,
      paddingTop: Platform.OS === "android" ? StatusBar.currentHeight : 0,
      backgroundColor: 'black',
      paddingBottom: 300

    }}>
      <Header location={"Book"} showBack={true} />
      <View style={{ padding: 16 }}>
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
          <Image
            style={{
              width: '100%',
              height: '100%',
              position: 'absolute',
              resizeMode: 'cover',
              opacity: 0.5,
            }}
            source={{ uri: book?.formats['image/jpeg'] }}
            blurRadius={Platform.OS === "android" ? 5 : 0}
          />
          {Platform.OS === "ios" && (
            <BlurView intensity={50} tint="dark" style={StyleSheet.absoluteFill} />
          )}
        </View>
        <View style={{ flexDirection: 'column', alignItems: 'center', gap: 10 }}>
          <Image style={{
            width: 200,
            aspectRatio: 3 / 4,
            objectFit: 'contain'
          }} source={{ uri: book?.formats['image/jpeg'] }} />


          <Text style={{ color: 'white', fontWeight: 600, fontSize: 19, textOverflow: 'break', marginBottom: 16 }}>{book?.title}</Text>
          <View style={{ width: '100%', flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <FontAwesome5 name="pen-nib" size={18} color="#ccc" />
            <Text style={{ color: 'white', textOverflow: 'break', flex: 1 }}>{book?.authors[0]?.name?.split(",")?.reverse()?.join(" ")}</Text>
          </View>

          <View style={{ width: '100%', flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
            {book?.subjects?.splice(0, 5).map((subject) => {
              return (
                <Text numberOfLines={1} key={subject} style={{ overflow: 'hidden', backgroundColor: '#0000005c', paddingHorizontal: 8, color: 'white', padding: 4, borderRadius: 20 }}>{subject}</Text>
              )
            })}
          </View>

        </View>
        <View style={{ paddingVertical: 16, flexDirection: 'column', gap: 16 }}>
          <Text style={{ color: 'white', fontWeight: '600', fontSize: 16 }}>
            Summary
          </Text>
          <View style={{ flexDirection: 'column', gap: 16 }}>
            <Text style={{ height: summaryExpanded ? null : 100, overflow: 'hidden', color: 'white' }}>{book?.summaries[0]}</Text>
            <Pressable onPress={() => setSummaryExpanded(!summaryExpanded)} style={{ width: '100%', borderColor: '#ccc', borderWidth: 1, justifyContent: 'center', padding: 8 }}>
              <Text style={{ color: 'white', fontSize: 16, textAlign: 'center' }}>{summaryExpanded ? "See Less" : "See More"}</Text>
            </Pressable>
          </View>
        </View>
        <TouchableOpacity onPress={() => router.push(`/(stack)/Reader/${book?.id}`)} style={{ backgroundColor: 'green', padding: '10', borderRadius: 10, marginBottom: 30 }}>
          <Text style={{ color: 'white', fontSize: 20, textAlign: 'center' }}>Read Now</Text>
        </TouchableOpacity>

      </View>
    </ScrollView>
  )
}

export default BookDetail

