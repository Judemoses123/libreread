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
        </Stack>
    );
}
