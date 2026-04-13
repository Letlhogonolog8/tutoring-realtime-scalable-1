import { supabase } from './supabase';

interface PaymentProofFile {
  uri: string;
  name: string;
  mimeType?: string;
}

export interface Payment {
  id: string;
  booking_id: string;
  user_id: string;
  amount: number;
  currency: string;
  payment_method: string;
  status: 'pending' | 'confirmed' | 'completed' | 'failed' | 'refunded';
  payment_reference: string;
  transaction_id?: string;
  payment_proof_url?: string;
  metadata?: any;
  notes?: string;
  paid_at?: string;
  confirmed_at?: string;
  created_at: string;
  updated_at: string;
}

export interface PaymentMethod {
  id: string;
  name: string;
  type: 'eft' | 'card' | 'cash';
  description: string;
  instructions: string;
  bank_details?: {
    bank_name: string;
    account_name: string;
    account_number: string;
    branch_code: string;
    account_type: string;
    reference_format: string;
  };
  is_active: boolean;
  display_order: number;
}

export interface PaymentHistory extends Payment {
  service_type: string;
  service_category: string;
  preferred_date: string;
  full_name: string;
  email: string;
}

// Get available payment methods
export async function getPaymentMethods() {
  const { data, error } = await supabase
    .from('payment_methods')
    .select('*')
    .eq('is_active', true)
    .order('display_order', { ascending: true });

  return { data: data as PaymentMethod[] | null, error };
}

// Create a payment for a booking
export async function createPayment(params: {
  bookingId: string;
  amount: number;
  paymentMethod: string;
  notes?: string;
}) {
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user) {
    return { data: null, error: new Error('User not authenticated') };
  }

  const { data, error } = await supabase
    .from('payments')
    .insert({
      booking_id: params.bookingId,
      user_id: user.id,
      amount: params.amount,
      payment_method: params.paymentMethod,
      notes: params.notes,
      status: 'pending',
    })
    .select()
    .single();

  return { data: data as Payment | null, error };
}

// Get payment by booking ID
export async function getPaymentByBookingId(bookingId: string) {
  const { data, error } = await supabase
    .from('payments')
    .select('*')
    .eq('booking_id', bookingId)
    .single();

  return { data: data as Payment | null, error };
}

// Get payment by reference
export async function getPaymentByReference(reference: string) {
  const { data, error } = await supabase
    .from('payments')
    .select('*')
    .eq('payment_reference', reference)
    .single();

  return { data: data as Payment | null, error };
}

// Get user's payment history
export async function getUserPaymentHistory() {
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user) {
    return { data: null, error: new Error('User not authenticated') };
  }

  const { data, error } = await supabase
    .from('payment_history')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  return { data: data as PaymentHistory[] | null, error };
}

// Update payment status (for admin or after verification)
export async function updatePaymentStatus(
  paymentId: string,
  status: Payment['status'],
  transactionId?: string
) {
  const updates: any = {
    status,
    updated_at: new Date().toISOString(),
  };

  if (transactionId) {
    updates.transaction_id = transactionId;
  }

  if (status === 'confirmed' || status === 'completed') {
    updates.confirmed_at = new Date().toISOString();
  }

  const { data, error } = await supabase
    .from('payments')
    .update(updates)
    .eq('id', paymentId)
    .select()
    .single();

  return { data: data as Payment | null, error };
}

// Mark payment as paid (user confirms they've made the payment)
export async function markPaymentAsPaid(paymentId: string, transactionId?: string) {
  const updates: any = {
    paid_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  if (transactionId) {
    updates.transaction_id = transactionId;
  }

  const { data, error } = await supabase
    .from('payments')
    .update(updates)
    .eq('id', paymentId)
    .select()
    .single();

  return { data: data as Payment | null, error };
}

export async function uploadPaymentProof(
  paymentId: string,
  file: PaymentProofFile
): Promise<{ success: boolean; url?: string; error?: string }> {
  try {
    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession();

    const user = session?.user ?? null;
    if (sessionError || !user) {
      return { success: false, error: 'User not authenticated' };
    }

    const safeFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const filePath = `${user.id}/payment-proofs/${paymentId}-${Date.now()}-${safeFileName}`;
    const fileResponse = await fetch(file.uri);
    const arrayBuffer = await fileResponse.arrayBuffer();

    const { error: uploadError } = await supabase.storage
      .from('documents')
      .upload(filePath, arrayBuffer, {
        contentType: file.mimeType || 'application/octet-stream',
        upsert: false,
      });

    if (uploadError) {
      throw uploadError;
    }

    const { error: updateError } = await supabase
      .from('payments')
      .update({
        payment_proof_url: filePath,
        paid_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', paymentId);

    if (updateError) {
      throw updateError;
    }

    return { success: true, url: filePath };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Failed to upload payment proof' };
  }
}

export async function getPaymentProofSignedUrl(
  storagePath: string
): Promise<{ url: string | null; error?: string }> {
  try {
    const { data, error } = await supabase.storage
      .from('documents')
      .createSignedUrl(storagePath, 60 * 60 * 2);

    if (error) throw error;
    return { url: data.signedUrl };
  } catch (err: any) {
    return { url: null, error: err?.message || 'Failed to generate proof URL' };
  }
}

export function isPaymentProofPath(value?: string): boolean {
  return !!value && !value.startsWith('http');
}

export async function getUserPaymentSummary() {
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user) {
    return { data: null, error: new Error('User not authenticated') };
  }

  const { data, error } = await supabase
    .rpc('get_user_payment_summary', { target_user_id: user.id });

  return { data: data?.[0] || null, error };
}

// Calculate service price (based on service type)
export function calculateServicePrice(serviceType: string): number {
  const prices: Record<string, number> = {
    'Thesis Proposal': 800,
    'Literature Review': 1000,
    'Research Methodology': 900,
    'Data Collection & Analysis': 1200,
    'Full Thesis': 5000,
    'Language Editing': 500,
    'Proofreading': 400,
    'Academic Editing': 600,
    'Business Profile': 900,
    'Business Plan': 900,
    'CK, BBBEE, CSD & SARS': 600,
    'Bookkeeping & Accounting': 800,
  };

  return prices[serviceType] || 800;
}

// Format currency
export function formatCurrency(amount: number, currency: string = 'ZAR'): string {
  return new Intl.NumberFormat('en-ZA', {
    style: 'currency',
    currency: currency,
    minimumFractionDigits: 2,
  }).format(amount);
}

// Get payment status color
export function getPaymentStatusColor(status: Payment['status']): string {
  const colors: Record<Payment['status'], string> = {
    pending: '#F59E0B',
    confirmed: '#10B981',
    completed: '#3B82F6',
    failed: '#EF4444',
    refunded: '#6B7280',
  };
  return colors[status] || '#6B7280';
}

// Get payment status label
export function getPaymentStatusLabel(status: Payment['status']): string {
  const labels: Record<Payment['status'], string> = {
    pending: 'Pending',
    confirmed: 'Confirmed',
    completed: 'Completed',
    failed: 'Failed',
    refunded: 'Refunded',
  };
  return labels[status] || 'Unknown';
}
