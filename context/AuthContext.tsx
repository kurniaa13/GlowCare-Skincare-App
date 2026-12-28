// 1.1 IMPORT SECTION
import React, { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { notify } from "@/lib/notify";

// 1.2 AUTH CONTEXT INTERFACE
interface AuthContextType {
  user: User | null;
  session: Session | null;
  isLoading: boolean;
  signOut: () => Promise<void>;
}

// 1.3 CREATE CONTEXT INSTANCE
const AuthContext = createContext<AuthContextType | undefined>(undefined);

// 1.4 GLOBAL AUTH PROVIDER COMPONENT (CODELAB 4 CHALLENGE)
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    let mounted = true;
    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      console.log("Auth Event Fired:", event); // 'SIGNED_IN', 'SIGNED_OUT', 'TOKEN_REFRESHED'
      setSession(session);
      setUser(session?.user ?? null);
      setIsLoading(false);
    });

    // Pulihkan session tersimpan dan pastikan kegagalan storage tidak menahan splash selamanya.
    void supabase.auth.getSession()
      .then(({ data, error }) => {
        if (error) throw error;
        if (!mounted) return;
        setSession(data.session);
        setUser(data.session?.user ?? null);
      })
      .catch((error: unknown) => {
        console.error("Session restore failed:", error);
        if (mounted) {
          setSession(null);
          setUser(null);
        }
      })
      .finally(() => { if (mounted) setIsLoading(false); });

    return () => {
      mounted = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  const signOut = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
    } catch (error) {
      notify('Gagal keluar', error instanceof Error ? error.message : 'Coba lagi beberapa saat.');
    }
  };

  return (
    <AuthContext.Provider value={{ user, session, isLoading, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

// 1.5 CUSTOM HOOK: USEAUTH
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider!");
  }
  return context;
}
