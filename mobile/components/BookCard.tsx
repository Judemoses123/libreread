import React from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";

const statusColor = (status: string) => {
    switch (status) {
        case 'reading': return '#3498db';
        case 'to-read': return '#f1c40f';
        case 'read': return '#2ecc71';
        default: return '#777';
    }
}

const BookCard = ({ book }: { book: any }) => {
    // FIX: Use optional chaining and check multiple possible image locations
    const imageUrl = 
        book?.formats?.['image/jpeg'] || 
        book?.coverImage || 
        book?.cover || 
        'https://via.placeholder.com/150';

    // Handle different ID types (MongoDB _id vs Gutendex id)
    const bookId = book?._id || book?.gutenId || book?.id;

    return (
        <Pressable
            onPress={() => bookId && router.push(`/(stack)/BookDetail/${bookId}`)}
            style={styles.card}
        >
            <Image
                source={{ uri: imageUrl }}
                style={styles.cover}
                resizeMode="cover"
            />
            <Text style={styles.title} numberOfLines={2}>{book?.title ?? 'Unknown Title'}</Text>
            
            <Text style={styles.author} numberOfLines={1}>
                {book?.authors?.map((a: any) => a.name).join(', ') || 'Unknown Author'}
            </Text>

            {book?.status && (
                <View style={[styles.badge, { backgroundColor: statusColor(book.status) }]}>
                    <Text style={styles.badgeText}>{book.status.toUpperCase()}</Text>
                </View>
            )}
        </Pressable>
    );
};

export default BookCard;

const styles = StyleSheet.create({
    card: {
        width: 130,
        marginRight: 16,
        borderRadius: 12,
        backgroundColor: '#1c1c1e',
        padding: 8,
        elevation: 5,
    },
    cover: {
        width: '100%',
        aspectRatio: 3 / 4,
        borderRadius: 8,
        marginBottom: 8,
        backgroundColor: '#2c2c2e',
    },
    title: { color: 'white', fontWeight: '600', fontSize: 14 },
    author: { color: '#aaa', fontSize: 12, marginTop: 2 },
    badge: { position: 'absolute', top: 8, right: 8, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
    badgeText: { color: 'white', fontSize: 9, fontWeight: 'bold' },
});