import { Stack } from 'expo-router';

export default function StackLayout() {
    return (
        <Stack
            screenOptions={{
                headerShown: true,
                headerStyle: {
                    backgroundColor: '#1e1e1e',
                },
                headerTintColor: '#fff',
                headerTitleStyle: {
                    fontWeight: 'bold',
                },
            }}
        >
            <Stack.Screen name="BookDetail/[id]" options={{ title: "Book Details", headerShown: false }} />
            <Stack.Screen name="Reader/[id]" options={{ title: "Reader", headerShown: false }} />
            <Stack.Screen name="Discussion/[postId]" options={{ title: "Discussion", headerShown: false }} />
            <Stack.Screen name="Gutenberg" options={{ title: "Project Gutenberg", headerShown: false }} />
            <Stack.Screen name="HelpCenter" options={{ title: "Help Center", headerShown: false }} />
        </Stack>
    );
}
