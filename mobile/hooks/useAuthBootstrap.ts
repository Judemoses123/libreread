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

                if (!token) {
                    console.log("[AuthBootstrap] No token found, logging out");
                    dispatch(authLogout());
                    return;
                }

                setAuthToken(token);

                console.log("[AuthBootstrap] Fetching /auth/me with token", token);
                const res = await api.get("/auth/me", {
                    headers: { Authorization: `Bearer ${token}` },
                });

                console.log("[AuthBootstrap] User fetched:", res.data.user);

                dispatch(
                    authSuccess({
                        accessToken: token,
                        user: res.data.user,
                    })
                );
            } catch (err) {
                console.error("[AuthBootstrap] Failed to fetch user:", err);
                setAuthToken(undefined);
                dispatch(authLogout());
            } finally {
                setReady(true);
            }
        };

        bootstrap();
    }, [dispatch]);

    return ready;
};
