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

                setAuthToken(token);

                if (cachedUser) {
                    dispatch(authSuccess({ accessToken: token, user: JSON.parse(cachedUser) }));
                }

                try {
                    const res = await api.get("/auth/me");
                    const freshUser = res.data.user;

                    await SecureStore.setItemAsync("userProfile", JSON.stringify(freshUser));
                    dispatch(authSuccess({ accessToken: token, user: freshUser }));
                } catch (netErr) {
                    if (netErr.response?.status === 401 || netErr.response?.status === 403) {
                        dispatch(authLogout());
                    }
                }
            } catch (err) {
                console.error("Auth bootstrap failed", err);
            } finally {
                setReady(true);
            }
        };

        bootstrap();
    }, [dispatch]);

    return ready;
};
