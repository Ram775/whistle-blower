import { createContext, useState, useContext, useEffect } from 'react';
import api from '../api/axios'; // Apna axios path check kar lena

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true); // App load hote waqt check karne ke liye

    // ✅ Initial Load: Cookie valid hai ya nahi check karo
    useEffect(() => {
        const checkAuthStatus = async () => {
            try {
                // Backend me ek route hona chahiye jo cookie verify karke user de
                const response = await api.get('/profile'); 
                setUser(response.data.data);
            } catch (error) {
                // 401 aayega agar cookie valid nahi hai
                setUser(null);
            } finally {
                setLoading(false);
            }
        };

        checkAuthStatus();
    }, []);

    // ✅ Login Method
    const login = (userData) => {
        // userData backend login response se aayega
        setUser(userData); 
    };

    // ✅ Logout Method
    const logout = async () => {
        try {
            await api.post('/logout'); // Backend cookie clear karega
        } catch (error) {
            console.error("Logout error", error);
        } finally {
            setUser(null);
            window.location.href = '/login'; // Force redirect
        }
    };

    return (
        <AuthContext.Provider value={{ user, loading, login, logout }}>
            {!loading && children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);