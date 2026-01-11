import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { auth } from '../firebaseConfig.ts';

// Temporarily define User as any to comply with removal of firebase/auth imports
// In a production app, consider declaring a more specific interface or using a type declaration file for compat types.
interface User {
  uid: string;
  email: string | null;
  // Add other properties you might use from the User object
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  error: string | null;
  signup: (email: string, password: string) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!auth) {
      console.error("Firebase Auth not initialized. Cannot listen for auth state changes.");
      setError("Authentication service not available.");
      setLoading(false);
      return;
    }

    let authResolved = false;
    const timeout = setTimeout(() => {
      if (!authResolved) {
        console.warn("Auth state did not resolve within 2 seconds. Defaulting to Guest Ranger.");
        setUser(null); // Explicitly set user to null for guest
        setLoading(false);
        setError("Auth service slow to respond, proceeding as guest.");
        // We don't unsubscribe here, as onAuthStateChanged might still fire later, potentially updating state.
      }
    }, 2000); // 2 seconds fallback

    const unsubscribe = auth.onAuthStateChanged((currentUser: any) => {
      clearTimeout(timeout);
      authResolved = true; // Mark auth as resolved
      setUser(currentUser as User); // Cast to our local User interface
      setLoading(false);
      setError(null); // Clear any previous errors once auth state is received
    });
    
    return () => {
      clearTimeout(timeout); // Clear timeout on unmount
      unsubscribe();
    };
  }, []);

  const signup = async (email: string, password: string) => {
    if (!auth) {
      setError("Authentication service not available.");
      throw new Error("Auth service not available.");
    }
    setLoading(true);
    setError(null);
    try {
      // Use auth.createUserWithEmailAndPassword from the compat auth instance
      await auth.createUserWithEmailAndPassword(email, password);
    } catch (e: any) {
      setError(e.message);
      throw e; // Re-throw to allow component to catch and display
    } finally {
      setLoading(false);
    }
  };

  const login = async (email: string, password: string) => {
    if (!auth) {
      setError("Authentication service not available.");
      throw new Error("Auth service not available.");
    }
    setLoading(true);
    setError(null);
    try {
      // Use auth.signInWithEmailAndPassword from the compat auth instance
      await auth.signInWithEmailAndPassword(email, password);
    } catch (e: any) {
      setError(e.message);
      throw e;
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    if (!auth) {
      setError("Authentication service not available.");
      throw new Error("Auth service not available.");
    }
    setLoading(true);
    setError(null);
    try {
      // Use auth.signOut from the compat auth instance
      await auth.signOut();
    } catch (e: any) {
      setError(e.message);
      throw e;
    } finally {
      setLoading(false);
    }
  };

  const value = { user, loading, error, signup, login, logout };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};