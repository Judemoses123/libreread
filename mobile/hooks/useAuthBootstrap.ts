import { useEffect, useState } from "react";
import * as SecureStore from "expo-secure-store";
import { useDispatch } from "react-redux";
import { api } from "@/services/api";
import { setAuthToken } from "@/services/api";
import { authSuccess, authLogout } from "@/store/reducers/authSlice";

export const useAuthBootstrap = () => {
    const dispatch = useDispatch();
    const [ready, setReady] = useState(false);

    useEffect(() => {
        const bootstrap = async () => {
            try {
                const token = await SecureStore.getItemAsync("accessToken");
                const cachedUser = await SecureStore.getItemAsync("userProfile");

                if (!token) {
                    dispatch(authLogout());
                    return;
                }

                // Set token immediately for any background syncs that might start
                setAuthToken(token);

                // If we have a cached user, dispatch success immediately so the UI renders
                if (cachedUser) {
                    dispatch(authSuccess({ accessToken: token, user: JSON.parse(cachedUser) }));
                }

                // Attempt to refresh profile from server in the background
                try {
                    const res = await api.get("/auth/me");
                    const freshUser = res.data.user;

                    // Update cache with fresh data
                    await SecureStore.setItemAsync("userProfile", JSON.stringify(freshUser));
                    dispatch(authSuccess({ accessToken: token, user: freshUser }));
                } catch (netErr) {
                    console.log("[Auth] Background profile refresh failed (offline), using cache.");
                    // Only logout if the server explicitly says the token is invalid (401/403)
                    if (netErr.response?.status === 401 || netErr.response?.status === 403) {
                        dispatch(authLogout());
                    }
                }
            } catch (err) {
                console.error("[AuthBootstrap] Critical Error:", err);
            } finally {
                setReady(true);
            }
        };

        bootstrap();
    }, [dispatch]);

    return ready;
};
