// =====================================================
// Safety Observations - API & Logic
// =====================================================

import { supabase, getCurrentUser } from './supabase.js';

// =====================================================
// 1. جلب جميع الملاحظات (مع فلاتر)
// =====================================================
export async function getObservations(filters = {}) {
    let query = supabase
        .from('safety_observations')
        .select(`
            *,
            reported_by_user:reported_by(full_name_en, employee_id),
            assigned_to_user:assigned_to(full_name_en, employee_id),
            reviewed_by_user:reviewed_by(full_name_en, employee_id),
            closed_by_user:closed_by(full_name_en, employee_id)
        `)
        .order('created_at', { ascending: false });
    
    // تطبيق الفلاتر
    if (filters.status) query = query.eq('status', filters.status);
    if (filters.type) query = query.eq('observation_type', filters.type);
    if (filters.plant) query = query.eq('plant', filters.plant);
    if (filters.severity) query = query.eq('severity', filters.severity);
    if (filters.search) {
        query = query.or(`title.ilike.%${filters.search}%,description.ilike.%${filters.search}%`);
    }
    if (filters.assignedTo) query = query.eq('assigned_to', filters.assignedTo);
    
    const { data, error } = await query;
    if (error) {
        console.error('Error fetching observations:', error);
        return [];
    }
    return data;
}

// =====================================================
// 2. جلب ملاحظة واحدة بالمعرف
// =====================================================
export async function getObservationById(id) {
    const { data, error } = await supabase
        .from('safety_observations')
        .select(`
            *,
            reported_by_user:reported_by(full_name_en, employee_id),
            assigned_to_user:assigned_to(full_name_en, employee_id),
            reviewed_by_user:reviewed_by(full_name_en, employee_id),
            closed_by_user:closed_by(full_name_en, employee_id),
            actions:observation_actions(*)
        `)
        .eq('id', id)
        .single();
    
    if (error) {
        console.error('Error fetching observation:', error);
        return null;
    }
    return data;
}

// =====================================================
// 3. إنشاء ملاحظة جديدة
// =====================================================
export async function createObservation(observationData) {
    const user = await getCurrentUser();
    if (!user) {
        return { success: false, error: 'User not authenticated' };
    }
    
    // توليد رقم الملاحظة تلقائياً
    const { data: lastObs } = await supabase
        .from('safety_observations')
        .select('observation_number')
        .order('created_at', { ascending: false })
        .limit(1);
    
    let nextNumber = 'OBS-2026-0001';
    if (lastObs && lastObs.length > 0) {
        const match = lastObs[0].observation_number.match(/OBS-2026-(\d+)/);
        if (match) {
            const num = parseInt(match[1]) + 1;
            nextNumber = `OBS-2026-${String(num).padStart(4, '0')}`;
        }
    }
    
    const { data, error } = await supabase
        .from('safety_observations')
        .insert({
            observation_number: nextNumber,
            observation_type: observationData.type,
            title: observationData.title,
            description: observationData.description,
            location: observationData.location,
            plant: observationData.plant,
            department: observationData.department,
            reported_by: user.id,
            severity: observationData.severity || 'Medium',
            urgency: observationData.urgency || 'This Week',
            immediate_action: observationData.immediate_action,
            corrective_action: observationData.corrective_action,
            preventive_action: observationData.preventive_action,
            assigned_to: observationData.assigned_to || null,
            due_date: observationData.due_date || null,
            photos: observationData.photos || [],
            attachments: observationData.attachments || [],
            status: 'open'
        })
        .select()
        .single();
    
    if (error) {
        console.error('Error creating observation:', error);
        return { success: false, error: error.message };
    }
    
    return { success: true, data: data };
}

// =====================================================
// 4. تحديث الملاحظة
// =====================================================
export async function updateObservation(id, observationData) {
    const user = await getCurrentUser();
    if (!user) {
        return { success: false, error: 'User not authenticated' };
    }
    
    const { data, error } = await supabase
        .from('safety_observations')
        .update({
            title: observationData.title,
            description: observationData.description,
            location: observationData.location,
            plant: observationData.plant,
            severity: observationData.severity,
            urgency: observationData.urgency,
            immediate_action: observationData.immediate_action,
            corrective_action: observationData.corrective_action,
            preventive_action: observationData.preventive_action,
            assigned_to: observationData.assigned_to,
            due_date: observationData.due_date,
            updated_at: new Date().toISOString()
        })
        .eq('id', id)
        .select()
        .single();
    
    if (error) {
        console.error('Error updating observation:', error);
        return { success: false, error: error.message };
    }
    
    return { success: true, data: data };
}

// =====================================================
// 5. مراجعة الملاحظة (قبول أو رفض)
// =====================================================
export async function reviewObservation(id, notes, reviewResult = 'approved') {
    const user = await getCurrentUser();
    if (!user) {
        return { success: false, error: 'User not authenticated' };
    }
    
    const status = reviewResult === 'approved' ? 'in_progress' : 'rejected';
    
    const { data, error } = await supabase
        .from('safety_observations')
        .update({
            status: status,
            reviewed_by: user.id,
            reviewed_at: new Date().toISOString(),
            closure_notes: notes
        })
        .eq('id', id)
        .select()
        .single();
    
    if (error) {
        console.error('Error reviewing observation:', error);
        return { success: false, error: error.message };
    }
    
    return { success: true, data: data };
}

// =====================================================
// 6. إغلاق الملاحظة
// =====================================================
export async function closeObservation(id, closureNotes) {
    const user = await getCurrentUser();
    if (!user) {
        return { success: false, error: 'User not authenticated' };
    }
    
    const { data, error } = await supabase
        .from('safety_observations')
        .update({
            status: 'closed',
            closed_by: user.id,
            closed_at: new Date().toISOString(),
            closure_notes: closureNotes
        })
        .eq('id', id)
        .select()
        .single();
    
    if (error) {
        console.error('Error closing observation:', error);
        return { success: false, error: error.message };
    }
    
    return { success: true, data: data };
}

// =====================================================
// 7. جلب الإحصائيات
// =====================================================
export async function getObservationStats() {
    const { data: total } = await supabase
        .from('safety_observations')
        .select('*', { count: 'exact', head: true });
    
    const { data: open } = await supabase
        .from('safety_observations')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'open');
    
    const { data: inProgress } = await supabase
        .from('safety_observations')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'in_progress');
    
    const { data: closed } = await supabase
        .from('safety_observations')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'closed');
    
    const { data: rejected } = await supabase
        .from('safety_observations')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'rejected');
    
    return {
        total: total?.length || 0,
        open: open?.length || 0,
        in_progress: inProgress?.length || 0,
        closed: closed?.length || 0,
        rejected: rejected?.length || 0
    };
}

// =====================================================
// 8. حذف ملاحظة (للإدارة فقط)
// =====================================================
export async function deleteObservation(id) {
    const user = await getCurrentUser();
    if (!user) {
        return { success: false, error: 'User not authenticated' };
    }
    
    const { error } = await supabase
        .from('safety_observations')
        .delete()
        .eq('id', id);
    
    if (error) {
        console.error('Error deleting observation:', error);
        return { success: false, error: error.message };
    }
    
    return { success: true };
}