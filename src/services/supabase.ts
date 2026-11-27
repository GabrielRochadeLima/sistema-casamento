import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { CoupleSettings, WeddingContract, HomeProduct, ItemDispute } from '../types';

const rawUrl = (import.meta.env.VITE_SUPABASE_URL || (import.meta.env as any).SUPABASE_URL || '') as string;
const rawKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || (import.meta.env as any).SUPABASE_ANON_KEY || '') as string;
const rawSchema = (import.meta.env.VITE_SUPABASE_SCHEMA || (import.meta.env as any).SUPABASE_SCHEMA || 'public') as string;

const envUrl = rawUrl.replace(/['";\s]/g, '').trim();
const envKey = rawKey.replace(/['";\s]/g, '').trim();
const envSchema = rawSchema.replace(/['";\s]/g, '').trim() || 'public';

let supabaseInstance: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient | null {
  if (supabaseInstance) return supabaseInstance;

  const url = envUrl?.trim();
  const key = envKey?.trim();

  if (url && key && url.startsWith('http')) {
    try {
      const options = envSchema && envSchema !== 'public' ? { db: { schema: envSchema } } : undefined;
      supabaseInstance = createClient(url, key, options);
      return supabaseInstance;
    } catch (err) {
      console.warn('Erro ao inicializar cliente Supabase:', err);
    }
  }
  return null;
}

export function isSupabaseConfigured(): boolean {
  return !!getSupabase();
}

// ----------------------------------------------------
// SETTINGS
// ----------------------------------------------------
export async function fetchSettingsSupabase(): Promise<CoupleSettings | null> {
  const sb = getSupabase();
  if (!sb) return null;

  try {
    const { data, error } = await sb
      .from('settings')
      .select('*')
      .eq('id', 'current')
      .maybeSingle();

    if (error) throw error;
    if (!data) return null;

    return {
      coupleName: data.couple_name,
      weddingDate: data.wedding_date,
      weddingBudget: Number(data.wedding_budget),
      homeBudget: Number(data.home_budget),
      couplePasscode: data.couple_passcode || '1234',
      geminiApiKey: data.gemini_api_key || ''
    };
  } catch (err) {
    console.warn('Erro ao buscar settings no Supabase:', err);
    return null;
  }
}

export async function upsertSettingsSupabase(settings: CoupleSettings): Promise<void> {
  const sb = getSupabase();
  if (!sb) return;

  try {
    await sb.from('settings').upsert({
      id: 'current',
      couple_name: settings.coupleName,
      wedding_date: settings.weddingDate,
      wedding_budget: settings.weddingBudget,
      home_budget: settings.homeBudget,
      couple_passcode: settings.couplePasscode,
      gemini_api_key: settings.geminiApiKey || '',
      updated_at: new Date().toISOString()
    });
  } catch (err) {
    console.warn('Erro ao salvar settings no Supabase:', err);
  }
}

// ----------------------------------------------------
// WEDDING CONTRACTS
// ----------------------------------------------------
export async function fetchContractsSupabase(): Promise<WeddingContract[] | null> {
  const sb = getSupabase();
  if (!sb) return null;

  try {
    const { data, error } = await sb
      .from('wedding_contracts')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    if (!data) return null;

    return data.map(item => ({
      id: item.id,
      category: item.category,
      vendorName: item.vendor_name,
      totalAmount: Number(item.total_amount),
      downPayment: Number(item.down_payment || 0),
      contactName: item.contact_name,
      contactPhone: item.contact_phone,
      notes: item.notes,
      installments: item.installments || [],
      createdAt: item.created_at
    }));
  } catch (err) {
    console.warn('Erro ao buscar contratos no Supabase:', err);
    return null;
  }
}

export async function upsertContractSupabase(contract: WeddingContract): Promise<void> {
  const sb = getSupabase();
  if (!sb) return;

  try {
    await sb.from('wedding_contracts').upsert({
      id: contract.id,
      category: contract.category,
      vendor_name: contract.vendorName,
      total_amount: contract.totalAmount,
      down_payment: contract.downPayment,
      contact_name: contract.contactName || null,
      contact_phone: contract.contactPhone || null,
      notes: contract.notes || null,
      installments: contract.installments,
      created_at: contract.createdAt
    });
  } catch (err) {
    console.warn('Erro ao salvar contrato no Supabase:', err);
  }
}

export async function deleteContractSupabase(id: string): Promise<void> {
  const sb = getSupabase();
  if (!sb) return;
  try {
    await sb.from('wedding_contracts').delete().eq('id', id);
  } catch (err) {
    console.warn('Erro ao excluir contrato no Supabase:', err);
  }
}

// ----------------------------------------------------
// HOME PRODUCTS
// ----------------------------------------------------
export async function fetchProductsSupabase(): Promise<HomeProduct[] | null> {
  const sb = getSupabase();
  if (!sb) return null;

  try {
    const { data, error } = await sb
      .from('home_products')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    if (!data) return null;

    return data.map(p => ({
      id: p.id,
      room: p.room,
      name: p.name,
      estimatedPrice: Number(p.estimated_price),
      paidPrice: p.paid_price ? Number(p.paid_price) : undefined,
      status: p.status,
      priority: p.priority,
      brandOrModel: p.brand_or_model,
      specs: p.specs,
      storeLink: p.store_link,
      createdAt: p.created_at,
      purchasedAt: p.purchased_at
    }));
  } catch (err) {
    console.warn('Erro ao buscar produtos no Supabase:', err);
    return null;
  }
}

export async function upsertProductSupabase(product: HomeProduct): Promise<void> {
  const sb = getSupabase();
  if (!sb) return;

  try {
    await sb.from('home_products').upsert({
      id: product.id,
      room: product.room,
      name: product.name,
      estimated_price: product.estimatedPrice,
      paid_price: product.paidPrice || null,
      status: product.status,
      priority: product.priority,
      brand_or_model: product.brandOrModel || null,
      specs: product.specs || null,
      store_link: product.storeLink || null,
      created_at: product.createdAt,
      purchased_at: product.purchasedAt || null
    });
  } catch (err) {
    console.warn('Erro ao salvar produto no Supabase:', err);
  }
}

export async function deleteProductSupabase(id: string): Promise<void> {
  const sb = getSupabase();
  if (!sb) return;
  try {
    await sb.from('home_products').delete().eq('id', id);
  } catch (err) {
    console.warn('Erro ao excluir produto no Supabase:', err);
  }
}

// ----------------------------------------------------
// ITEM DISPUTES
// ----------------------------------------------------
export async function fetchDisputesSupabase(): Promise<ItemDispute[] | null> {
  const sb = getSupabase();
  if (!sb) return null;

  try {
    const { data, error } = await sb
      .from('item_disputes')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    if (!data) return null;

    return data.map(d => ({
      id: d.id,
      title: d.title,
      room: d.room,
      optionA: d.option_a,
      optionB: d.option_b,
      decisionStatus: d.decision_status,
      aiVerdict: d.ai_verdict,
      createdAt: d.created_at
    }));
  } catch (err) {
    console.warn('Erro ao buscar disputas no Supabase:', err);
    return null;
  }
}

export async function upsertDisputeSupabase(dispute: ItemDispute): Promise<void> {
  const sb = getSupabase();
  if (!sb) return;

  try {
    await sb.from('item_disputes').upsert({
      id: dispute.id,
      title: dispute.title,
      room: dispute.room,
      option_a: dispute.optionA,
      option_b: dispute.optionB,
      decision_status: dispute.decisionStatus,
      ai_verdict: dispute.aiVerdict || null,
      created_at: dispute.createdAt
    });
  } catch (err) {
    console.warn('Erro ao salvar disputa no Supabase:', err);
  }
}

export async function deleteDisputeSupabase(id: string): Promise<void> {
  const sb = getSupabase();
  if (!sb) return;
  try {
    await sb.from('item_disputes').delete().eq('id', id);
  } catch (err) {
    console.warn('Erro ao excluir disputa no Supabase:', err);
  }
}

// ----------------------------------------------------
// MIGRAÇÃO COMPLETA: Local -> Supabase
// ----------------------------------------------------
export async function migrateAllLocalToSupabase(
  settings: CoupleSettings,
  contracts: WeddingContract[],
  products: HomeProduct[],
  disputes: ItemDispute[]
): Promise<{ success: boolean; message: string }> {
  const sb = getSupabase();
  if (!sb) {
    return { success: false, message: 'Supabase não está configurado no .env' };
  }

  try {
    // 1. Settings
    await upsertSettingsSupabase(settings);

    // 2. Contracts
    for (const c of contracts) {
      await upsertContractSupabase(c);
    }

    // 3. Products
    for (const p of products) {
      await upsertProductSupabase(p);
    }

    // 4. Disputes
    for (const d of disputes) {
      await upsertDisputeSupabase(d);
    }

    return { success: true, message: 'Todos os dados locais foram migrados com sucesso para o Supabase!' };
  } catch (err: any) {
    return { success: false, message: `Falha na migração: ${err?.message || err}` };
  }
}
