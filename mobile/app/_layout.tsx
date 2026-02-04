import { DarkTheme, DefaultTheme, ThemeProvider } from "@react-navigation/native";
import { useFonts } from "expo-font";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { Slot } from "expo-router";
import "react-native-reanimated";
import { Provider } from "react-redux";
import { View, ActivityIndicator } from "react-native";

import store from "../store/store";
import { useColorScheme } from "@/hooks/useColorScheme";
import { useAuthBootstrap } from "@/hooks/useAuthBootstrap";

SplashScreen.preventAutoHideAsync();

function AppBootstrap() {
  const ready = useAuthBootstrap();

  if (!ready) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: "#0A0A0A",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return <Slot />;
}

export default function RootLayout() {
  const colorScheme = useColorScheme();

  const [loaded] = useFonts({
    SpaceMono: require("../assets/fonts/SpaceMono-Regular.ttf"),
  });

  useEffect(() => {
    if (loaded) {
      SplashScreen.hideAsync();
    }
  }, [loaded]);

  if (!loaded) return null;

  return (
    <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
      <Provider store={store}>
        <AppBootstrap />
        <StatusBar style="auto" />
      </Provider>
    </ThemeProvider>
  );
}
