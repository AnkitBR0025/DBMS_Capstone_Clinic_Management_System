import { createContext, useContext, useEffect, useMemo, useState } from "react";
import api from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [, setProfileImageVersion] = useState(0);
    const profileImage = user?.id
        ? localStorage.getItem(`healthdesk_profile_image_${user.id}`)
        : null;

    useEffect(() => {
        let active = true;
        const token = localStorage.getItem("healthdesk_token");

        if (!token) {
            setLoading(false);
            return () => {
                active = false;
            };
        }

        api.get("/auth/me")
            .then((response) => {
                if (active) setUser(response.data.data.user);
            })
            .catch(() => {
                localStorage.removeItem("healthdesk_token");
                if (active) setUser(null);
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, []);

    const value = useMemo(() => ({
        user,
        loading,
        profileImage,
        updateProfileImage: (image) => {
            if (!user?.id) return;
            const key = `healthdesk_profile_image_${user.id}`;
            if (image) localStorage.setItem(key, image);
            else localStorage.removeItem(key);
            setProfileImageVersion((version) => version + 1);
        },
        login: async (email, password) => {
            const response = await api.post("/auth/login", { email, password });
            localStorage.setItem("healthdesk_token", response.data.data.token);
            setUser(response.data.data.user);
            return response.data.data.user;
        },
        logout: () => {
            localStorage.removeItem("healthdesk_token");
            setUser(null);
        }
    }), [user, loading, profileImage]);

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) throw new Error("useAuth must be used within AuthProvider");
    return context;
}
