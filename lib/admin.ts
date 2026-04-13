import { supabase } from './supabase';

// ============================================================================
// TYPES
// ============================================================================

export interface AdminStats {
  bookings: {
    total: number;
    pending: number;
    confirmed: number;
    completed: number;
    cancelled: number;
    unique_clients: number;
    last_7_days: number;
    last_30_days: number;
  };
  revenue: {
    total: number;
    pending: number;
    confirmed: number;
    completed: number;
    average: number;
    last_7_days: number;
    last_30_days: number;
  };
}

export interface PopularService {
  service_type: string;
  service_category: string;
  booking_count: number;
  unique_clients: number;
  confirmation_rate: number;
  last_booking_date: string;
}

export interface ClientActivity {
  client_id: string;
  full_name: string;
  email: string;
  phone: string;
  registered_at: string;
  total_bookings: number;
  total_payments: number;
  total_spent: number;
  last_booking_date: string;
  last_payment_date: string;
}

export interface RecentActivity {
  activity_type: 'booking' | 'payment' | 'message';
  activity_id: string;
  user_id: string;
  user_name: string;
  user_email: string;
  description: string;
  status: string;
  created_at: string;
}

export interface AdminBooking {
  id: string;
  user_id: string;
  full_name: string;
  email: string;
  phone: string;
  service_category: string;
  service_type: string;
  preferred_date: string;
  preferred_time: string;
  additional_notes: string;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface AdminMessage {
  id: string;
  user_id: string;
  full_name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  hasMore: boolean;
}

// ============================================================================
// ROLE CHECKING
// ============================================================================

export async function checkIsAdmin(): Promise<boolean> {
  try {
    const { data, error } = await supabase.rpc('is_admin');
    if (!error && data === true) {
      return true;
    }
  } catch (err) {
    console.error('Error checking admin status via RPC:', err);
  }

  try {
    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession();

    const user = session?.user ?? null;

    if (sessionError || !user) {
      if (sessionError) {
        console.error('Error getting current session for admin fallback:', sessionError);
      }
      return false;
    }

    const { data: userRoleRow, error: userRoleError } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .maybeSingle();

    if (!userRoleError && (userRoleRow?.role === 'admin' || userRoleRow?.role === 'super_admin')) {
      return true;
    }

    const { data: profileRow, error: profileError } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .maybeSingle();

    if (!profileError && (profileRow?.role === 'admin' || profileRow?.role === 'super_admin')) {
      return true;
    }
  } catch (err) {
    console.error('Error checking admin status via fallback:', err);
  }

  return false;
}

export async function getUserRole(): Promise<string> {
  try {
    const { data, error } = await supabase.rpc('get_user_role');
    if (!error && data) {
      return data;
    }
  } catch (err) {
    console.error('Error getting user role via RPC:', err);
  }

  try {
    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession();

    const user = session?.user ?? null;

    if (sessionError || !user) {
      if (sessionError) {
        console.error('Error getting current session for role fallback:', sessionError);
      }
      return 'user';
    }

    const { data: userRoleRow, error: userRoleError } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .maybeSingle();

    if (!userRoleError && userRoleRow?.role) {
      return userRoleRow.role;
    }

    const { data: profileRow, error: profileError } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .maybeSingle();

    if (!profileError && profileRow?.role) {
      return profileRow.role;
    }
  } catch (err) {
    console.error('Error getting user role via fallback:', err);
  }

  return 'user';
}

// ============================================================================
// DASHBOARD STATISTICS
// ============================================================================

export async function getAdminStats(): Promise<AdminStats | null> {
  try {
    // Get booking stats
    const { data: bookingStats, error: bookingError } = await supabase
      .from('admin_booking_stats')
      .select('*')
      .single();

    if (bookingError) throw bookingError;

    // Get revenue stats
    const { data: revenueStats, error: revenueError } = await supabase
      .from('admin_revenue_stats')
      .select('*')
      .single();

    if (revenueError) throw revenueError;

    return {
      bookings: {
        total: bookingStats.total_bookings || 0,
        pending: bookingStats.pending_bookings || 0,
        confirmed: bookingStats.confirmed_bookings || 0,
        completed: bookingStats.completed_bookings || 0,
        cancelled: bookingStats.cancelled_bookings || 0,
        unique_clients: bookingStats.unique_clients || 0,
        last_7_days: bookingStats.bookings_last_7_days || 0,
        last_30_days: bookingStats.bookings_last_30_days || 0,
      },
      revenue: {
        total: parseFloat(revenueStats.total_revenue) || 0,
        pending: parseFloat(revenueStats.pending_revenue) || 0,
        confirmed: parseFloat(revenueStats.confirmed_revenue) || 0,
        completed: parseFloat(revenueStats.completed_revenue) || 0,
        average: parseFloat(revenueStats.average_payment) || 0,
        last_7_days: parseFloat(revenueStats.revenue_last_7_days) || 0,
        last_30_days: parseFloat(revenueStats.revenue_last_30_days) || 0,
      },
    };
  } catch (err) {
    console.error('Error fetching admin stats:', err);
    return null;
  }
}

export async function getPopularServices(): Promise<PopularService[]> {
  try {
    const { data, error } = await supabase
      .from('admin_popular_services')
      .select('*');

    if (error) throw error;
    return data || [];
  } catch (err) {
    console.error('Error fetching popular services:', err);
    return [];
  }
}

export async function getClientActivity(filters?: {
  search?: string;
  limit?: number;
  page?: number;
}): Promise<PaginatedResult<ClientActivity>> {
  try {
    const limit = filters?.limit ?? 25;
    const page = filters?.page ?? 1;
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    let query = supabase
      .from('admin_client_activity')
      .select('*', { count: 'exact' });

    if (filters?.search) {
      query = query.or(
        `full_name.ilike.%${filters.search}%,email.ilike.%${filters.search}%,phone.ilike.%${filters.search}%`
      );
    }

    const { data, error, count } = await query.range(from, to);

    if (error) throw error;
    return {
      data: data || [],
      total: count || 0,
      hasMore: (count || 0) > page * limit,
    };
  } catch (err) {
    console.error('Error fetching client activity:', err);
    return { data: [], total: 0, hasMore: false };
  }
}

export async function getRecentActivity(): Promise<RecentActivity[]> {
  try {
    const { data, error } = await supabase
      .from('admin_recent_activity')
      .select('*');

    if (error) throw error;
    return data || [];
  } catch (err) {
    console.error('Error fetching recent activity:', err);
    return [];
  }
}

// ============================================================================
// BOOKINGS MANAGEMENT
// ============================================================================

export type BookingSortField = 'created_at' | 'preferred_date' | 'status' | 'service_type';

export async function getAllBookings(filters?: {
  status?: string;
  search?: string;
  limit?: number;
  page?: number;
  sortField?: BookingSortField;
  sortAsc?: boolean;
}): Promise<PaginatedResult<AdminBooking>> {
  try {
    const limit = filters?.limit ?? 25;
    const page = filters?.page ?? 1;
    const from = (page - 1) * limit;
    const to = from + limit - 1;
    const sortField = filters?.sortField ?? 'created_at';
    const sortAsc = filters?.sortAsc ?? false;

    let query = supabase
      .from('bookings')
      .select('*', { count: 'exact' })
      .is('deleted_at', null)
      .order(sortField, { ascending: sortAsc });

    if (filters?.status) {
      query = query.eq('status', filters.status);
    }

    if (filters?.search) {
      query = query.or(
        `full_name.ilike.%${filters.search}%,email.ilike.%${filters.search}%,service_type.ilike.%${filters.search}%`
      );
    }

    query = query.range(from, to);

    const { data, error, count } = await query;
    if (error) throw error;
    return {
      data: data || [],
      total: count || 0,
      hasMore: (count || 0) > page * limit,
    };
  } catch (err) {
    console.error('Error fetching bookings:', err);
    return { data: [], total: 0, hasMore: false };
  }
}

export async function updateBookingStatus(
  bookingId: string,
  status: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabase.rpc('admin_update_booking_status', {
      p_booking_id: bookingId,
      p_status: status,
    });

    if (error) throw error;

    return { success: true };
  } catch (err: any) {
    console.error('Error updating booking status:', err);
    return { success: false, error: err.message };
  }
}

export async function deleteBooking(
  bookingId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabase.rpc('admin_archive_booking', {
      p_booking_id: bookingId,
    });

    if (error) throw error;

    return { success: true };
  } catch (err: any) {
    console.error('Error deleting booking:', err);
    return { success: false, error: err.message };
  }
}

// ============================================================================
// MESSAGES MANAGEMENT
// ============================================================================

export async function getAllMessages(filters?: {
  status?: string;
  search?: string;
  limit?: number;
  page?: number;
}): Promise<PaginatedResult<AdminMessage>> {
  try {
    const limit = filters?.limit ?? 25;
    const page = filters?.page ?? 1;
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    let query = supabase
      .from('contact_messages')
      .select('*', { count: 'exact' })
      .is('deleted_at', null)
      .order('created_at', { ascending: false });

    if (filters?.status) {
      query = query.eq('status', filters.status);
    }

    if (filters?.search) {
      query = query.or(
        `full_name.ilike.%${filters.search}%,email.ilike.%${filters.search}%,subject.ilike.%${filters.search}%`
      );
    }

    query = query.range(from, to);

    const { data, error, count } = await query;
    if (error) throw error;
    return {
      data: data || [],
      total: count || 0,
      hasMore: (count || 0) > page * limit,
    };
  } catch (err) {
    console.error('Error fetching messages:', err);
    return { data: [], total: 0, hasMore: false };
  }
}

export async function markMessageAsRead(
  messageId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabase.rpc('admin_mark_message_read', {
      p_message_id: messageId,
    });

    if (error) throw error;

    return { success: true };
  } catch (err: any) {
    console.error('Error marking message as read:', err);
    return { success: false, error: err.message };
  }
}

export async function deleteMessage(
  messageId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabase.rpc('admin_archive_message', {
      p_message_id: messageId,
    });

    if (error) throw error;

    return { success: true };
  } catch (err: any) {
    console.error('Error deleting message:', err);
    return { success: false, error: err.message };
  }
}

// ============================================================================
// PAYMENTS MANAGEMENT
// ============================================================================

export async function getAllPayments(filters?: {
  status?: string;
  search?: string;
  limit?: number;
  page?: number;
}): Promise<PaginatedResult<any>> {
  try {
    const limit = filters?.limit ?? 25;
    const page = filters?.page ?? 1;
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    let query = supabase
      .from('payment_history')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false });

    if (filters?.status) {
      query = query.eq('status', filters.status);
    }

    if (filters?.search) {
      query = query.or(
        `full_name.ilike.%${filters.search}%,email.ilike.%${filters.search}%,payment_reference.ilike.%${filters.search}%`
      );
    }

    query = query.range(from, to);

    const { data, error, count } = await query;
    if (error) throw error;
    return {
      data: data || [],
      total: count || 0,
      hasMore: (count || 0) > page * limit,
    };
  } catch (err) {
    console.error('Error fetching payments:', err);
    return { data: [], total: 0, hasMore: false };
  }
}

export async function confirmPayment(
  paymentId: string,
  transactionId?: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabase.rpc('admin_confirm_payment', {
      p_payment_id: paymentId,
      p_transaction_id: transactionId ?? null,
    });

    if (error) throw error;

    return { success: true };
  } catch (err: any) {
    console.error('Error confirming payment:', err);
    return { success: false, error: err.message };
  }
}

export async function getAuditLog(limit: number = 50) {
  try {
    const { data, error } = await supabase
      .from('admin_audit_log')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw error;
    return data || [];
  } catch (err) {
    console.error('Error fetching audit log:', err);
    return [];
  }
}
