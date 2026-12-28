import type { User } from '@supabase/supabase-js';

// app_metadata hanya bisa diubah dari server/SQL, jadi user tidak bisa mengangkat dirinya jadi admin.
export const isAdmin = (user: User | null) => user?.app_metadata?.role === 'admin';
