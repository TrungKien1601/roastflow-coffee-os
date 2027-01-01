import crypto from 'node:crypto';
import type { CurrencyCode, PaymentProvider } from '@roastflow/shared';

export interface PaymentIntentResult {
  providerRef: string;
  qrPayload?: string;
}

export interface PaymentAdapter {
  createIntent(params: {
    orderCode: string;
    amountMinor: number;
    currency: CurrencyCode;
  }): PaymentIntentResult;
}

export const WEBHOOK_SECRET =
  process.env.PAYMENT_WEBHOOK_SECRET || 'roastflow_demo_webhook_secret_v1';

export function signWebhookPayload(rawPayload: string, secret = WEBHOOK_SECRET): string {
  return crypto.createHmac('sha256', secret).update(rawPayload).digest('hex');
}

export function verifyWebhookSignature(
  rawPayload: string,
  signature: string | undefined,
  secret = WEBHOOK_SECRET
): boolean {
  if (!signature) return false;
  const expected = signWebhookPayload(rawPayload, secret);
  const sigBuf = Buffer.from(signature, 'utf8');
  const expBuf = Buffer.from(expected, 'utf8');
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

class StripeSandboxAdapter implements PaymentAdapter {
  createIntent({ orderCode }: { orderCode: string }): PaymentIntentResult {
    const suffix = crypto.randomBytes(6).toString('hex');
    return {
      providerRef: `pi_rf_${orderCode.toLowerCase().replace(/[^a-z0-9]/g, '')}_${suffix}`,
    };
  }
}

class VietQRSandboxAdapter implements PaymentAdapter {
  createIntent({
    orderCode,
    amountMinor,
  }: {
    orderCode: string;
    amountMinor: number;
  }): PaymentIntentResult {
    const ref = `VQR-${orderCode}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    return {
      providerRef: ref,
      qrPayload: `VIETQR|BANK=VCB|ACC=9988776655|AMOUNT=${amountMinor}|MEMO=${orderCode}|NAME=ROASTFLOW ATELIER`,
    };
  }
}

class CashAdapter implements PaymentAdapter {
  createIntent({ orderCode }: { orderCode: string }): PaymentIntentResult {
    return {
      providerRef: `CASH-${orderCode}`,
    };
  }
}

const adapters: Record<PaymentProvider, PaymentAdapter> = {
  stripe: new StripeSandboxAdapter(),
  vietqr: new VietQRSandboxAdapter(),
  cash: new CashAdapter(),
};

export function getPaymentAdapter(provider: PaymentProvider): PaymentAdapter {
  return adapters[provider];
}
