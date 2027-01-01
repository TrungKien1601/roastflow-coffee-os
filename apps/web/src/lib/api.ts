import type {
  AiBaristaResponse,
  AnalyticsSummary,
  Branch,
  BranchStockFlags,
  Category,
  CreateOrderInput,
  LoyaltyAccount,
  ModifierGroup,
  Order,
  OrderStatus,
  PickupSlot,
  Product,
  Tenant,
  ToggleStockInput,
  UpdateThemeInput,
  Voucher,
} from '@roastflow/shared';

export interface BootstrapResponse {
  tenant: Tenant;
  branches: Branch[];
  activeBranch: Branch;
  categories: Category[];
  products: Product[];
  modifierGroups: ModifierGroup[];
  stockFlags: BranchStockFlags;
  pickupSlots: PickupSlot[];
  vouchers: Voucher[];
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    cache: 'no-store',
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  bootstrap(branchId?: string) {
    const qs = branchId ? `?branchId=${encodeURIComponent(branchId)}` : '';
    return request<BootstrapResponse>(`/api/v1/bootstrap${qs}`);
  },
  listOrders(branchId?: string) {
    const qs = branchId ? `?branchId=${encodeURIComponent(branchId)}` : '';
    return request<{ orders: Order[] }>(`/api/v1/orders${qs}`);
  },
  createOrder(input: CreateOrderInput) {
    return request<{ order: Order }>('/api/v1/orders', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },
  updateOrderStatus(id: string, status: OrderStatus, cancelReason?: string) {
    return request<{ order: Order }>(`/api/v1/orders/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, cancelReason }),
    });
  },
  simulateWebhook(orderId: string, eventId?: string, status: 'paid' | 'failed' = 'paid') {
    return request<{ ok: boolean; duplicate: boolean; order: Order }>(
      `/api/v1/payments/${encodeURIComponent(orderId)}/simulate-webhook`,
      {
        method: 'POST',
        body: JSON.stringify({ eventId, status }),
      }
    );
  },
  toggleStock(input: ToggleStockInput) {
    return request<{ stockFlags: BranchStockFlags }>('/api/v1/stock/toggle', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },
  updateTheme(input: UpdateThemeInput) {
    return request<{ tenant: Tenant }>('/api/v1/tenant/theme', {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
  },
  getLoyalty(phone: string) {
    return request<{ loyalty: LoyaltyAccount }>(`/api/v1/loyalty/${encodeURIComponent(phone)}`);
  },
  getAnalytics(branchId = 'all') {
    return request<AnalyticsSummary>(`/api/v1/analytics?branchId=${encodeURIComponent(branchId)}`);
  },
  askAiBarista(prompt: string, branchId: string, locale: 'en' | 'vi') {
    return request<AiBaristaResponse>('/api/v1/ai-barista', {
      method: 'POST',
      body: JSON.stringify({ prompt, branchId, locale }),
    });
  },
  resetDemo() {
    return request<{ ok: boolean }>('/api/v1/demo/reset', { method: 'POST', body: '{}' });
  },
};
