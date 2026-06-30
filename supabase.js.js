// =====================================================
// js/supabase.js - الاتصال بقاعدة البيانات
// =====================================================

import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/module/index.js';

// بيانات الاتصال الخاصة بك
const SUPABASE_URL = 'https://pcybgrpsritqbnpfeknd.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBjeWJncnBzcml0cWJucGZla25kIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzcyMzEzMjYsImV4cCI6MjA5MjgwNzMyNn0.M_cXs65hg-HpplJTs5D7JaOEx0ECb7FTcett7LYrRyw';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// =====================================================
// دوال المصادقة الأساسية
// =====================================================

export async function getCurrentUser() {
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error) return null;
    return user;
}

export async function signOut() {
    await supabase.auth.signOut();
}

export async function signIn(email, password) {
    const { data, error } = await supabase.auth.signInWithPassword({
        email: email,
        password: password
    });
    return { data, error };
}

// =====================================================
// جلب بيانات المستخدمين (للتعيين)
// =====================================================

export async function getUsers() {
    const { data, error } = await supabase
        .from('users')
        .select('id, full_name_en, employee_id, role')
        .eq('is_active', true)
        .order('full_name_en', { ascending: true });
    
    if (error) {
        console.error('Error fetching users:', error);
        return [];
    }
    return data;
}