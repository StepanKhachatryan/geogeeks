/**
 * Payment gate for the converter.
 *
 * The conversion itself runs in the browser, so this gate is a commercial
 * check, not a security boundary: anyone who reads the page source can reach
 * the converter without paying. It exists to make paying the obvious path, and
 * it stays off until an endpoint is configured.
 *
 * The flow: the visitor pays the Idram QR, writing their number in the payment
 * note, then enters that number here and sends the request. It reaches the
 * owner's Telegram immediately; nothing is asked of the visitor's own device,
 * because this work is done at a desk and Telegram usually lives on a phone.
 * Once the owner confirms, the page collects the code by polling and fills it
 * in. The code is checked by a Supabase Edge Function, which is the only party
 * that can see whether a code exists, is unused and belongs to that number.
 *
 * Once Idram's merchant keys are set on the backend, the owner drops out of it:
 * sending the request returns a bill, the customer pays that bill on Idram's own
 * page, Idram tells the backend, and the code arrives by the same polling. The
 * page asks which flow is live (`paymentMode`) rather than being rebuilt.
 */

/**
 * The one switch for charging. Off while the tax-authority (SRC) certificate for
 * accepting electronic payments is being arranged: the payment step still shows
 * as it will when charging, but the button that would open a bill hands over the
 * converted files instead, and nothing reaches the backend. Every part of the
 * flow stays in place. Set to true (or NEXT_PUBLIC_PAYMENT_REQUIRED=true on the
 * host) to charge again.
 */
export const PAYMENT_ENABLED = false;

export const PHONE_PREFIX = '+374';
export const PHONE_DIGITS = 8;
export const CODE_LENGTH = 6;

/** Ambiguous characters are left out: no I, O, 0 or 1. */
export const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export const IDRAM_QR_IMAGE = '/assets/img/payments/idram-qr.png';
export const IDRAM_LOGO_IMAGE = '/assets/img/payments/idram-logo.jpg';

/**
 * The account the QR points at. Shown as text as well, so a customer can pay by
 * ID from inside the Idram app when scanning is inconvenient, and so the step
 * still works if the QR image has not been added to the build.
 */
export const IDRAM_ID = process.env.NEXT_PUBLIC_IDRAM_ID ?? '750794530';

/**
 * The deployed verifier. Committed rather than left to host configuration, so
 * the live site is paid on the next deploy without touching dashboard settings.
 * It is a public URL; the secrets stay inside the Edge Function.
 */
const DEFAULT_ENDPOINT =
  'https://mejjprejtcyoyfoiocrq.supabase.co/functions/v1/geogeeks-verify-unlock';

/** Opens a request for a code and reports how the owner answered it. */
const DEFAULT_REQUEST_ENDPOINT =
  'https://mejjprejtcyoyfoiocrq.supabase.co/functions/v1/geogeeks-request-code';

export const SUPPORT_EMAIL = 'geogeeksllc@gmail.com';

export type UnlockConfig = {
  required: boolean;
  endpoint?: string;
  requestEndpoint?: string;
  price?: string;
  idramId: string;
};

/** Read at build time; every field can be overridden by the host. */
export function unlockConfig(): UnlockConfig {
  const flag = process.env.NEXT_PUBLIC_PAYMENT_REQUIRED;
  return {
    // The host's `NEXT_PUBLIC_PAYMENT_REQUIRED` wins over `PAYMENT_ENABLED`.
    required: flag ? flag === 'true' : PAYMENT_ENABLED,
    endpoint: process.env.NEXT_PUBLIC_UNLOCK_ENDPOINT ?? DEFAULT_ENDPOINT,
    requestEndpoint: process.env.NEXT_PUBLIC_REQUEST_ENDPOINT ?? DEFAULT_REQUEST_ENDPOINT,
    price: process.env.NEXT_PUBLIC_UNLOCK_PRICE,
    idramId: IDRAM_ID,
  };
}

export function normalizePhone(digits: string): string {
  return digits.replace(/\D/g, '').slice(0, PHONE_DIGITS);
}

export function isPhoneComplete(digits: string): boolean {
  return new RegExp(`^\\d{${PHONE_DIGITS}}$`).test(digits);
}

export function normalizeCode(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, CODE_LENGTH);
}

export function isCodeComplete(code: string): boolean {
  return new RegExp(`^[A-Z0-9]{${CODE_LENGTH}}$`).test(code);
}

export type VerifyOutcome = 'ok' | 'invalid' | 'expired' | 'rate' | 'network';

/** Asks the Edge Function whether this code unlocks a download for this number. */
export async function verifyCode(
  endpoint: string,
  phoneDigits: string,
  code: string,
): Promise<VerifyOutcome> {
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ phone: `${PHONE_PREFIX}${phoneDigits}`, code }),
    });
    if (response.status === 429) return 'rate';
    if (!response.ok) return 'network';
    const body: { ok?: boolean; reason?: string } = await response.json();
    if (body.ok) return 'ok';
    return body.reason === 'expired' ? 'expired' : 'invalid';
  } catch {
    return 'network';
  }
}

export type RequestStatus = 'pending' | 'linked' | 'approved' | 'rejected' | 'unknown';

/** The form that pays a bill on Idram's page, as the backend built it. */
export type IdramPayment = { action: string; fields: Record<string, string> };

export type CreatedRequest =
  | {
      ok: true;
      token: string;
      botUrl: string | null;
      notified: boolean;
      billNo: string | null;
      payment: IdramPayment | null;
    }
  | { ok: false; reason: 'rate' | 'invalid' | 'network' };

export type PaymentMode = 'idram' | 'manual';

/**
 * Whether Idram settles payments on its own or the owner confirms them. Any
 * doubt means manual: that flow works with no keys set at all.
 */
export async function paymentMode(endpoint: string): Promise<PaymentMode> {
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action: 'config' }),
    });
    if (!response.ok) return 'manual';
    const body: { ok?: boolean; idram?: boolean } = await response.json();
    return body.ok && body.idram ? 'idram' : 'manual';
  } catch {
    return 'manual';
  }
}

/** Only Idram's own payment page is accepted as the place a form posts to. */
function isIdramPayment(value: unknown): value is IdramPayment {
  if (!value || typeof value !== 'object') return false;
  const { action, fields } = value as Partial<IdramPayment>;
  if (typeof action !== 'string' || !action.startsWith('https://banking.idram.am/')) return false;
  return (
    !!fields &&
    typeof fields === 'object' &&
    Object.values(fields).every((field) => typeof field === 'string')
  );
}

/**
 * Tells the owner that this number has paid. `notified` says whether that
 * message could actually be delivered; when it could not, the page falls back to
 * asking for an email. The deep link is offered as a second route for the code,
 * for a customer who would rather receive it in Telegram.
 */
export async function createRequest(
  endpoint: string,
  phoneDigits: string,
  lang: string,
): Promise<CreatedRequest> {
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action: 'create', phone: `${PHONE_PREFIX}${phoneDigits}`, lang }),
    });
    if (response.status === 429) return { ok: false, reason: 'rate' };
    if (!response.ok) return { ok: false, reason: 'network' };
    const body: {
      ok?: boolean;
      token?: string;
      botUrl?: string | null;
      notified?: boolean;
      billNo?: string;
      payment?: unknown;
    } = await response.json();
    if (!body.ok || !body.token) return { ok: false, reason: 'invalid' };
    return {
      ok: true,
      token: body.token,
      botUrl: body.botUrl ?? null,
      notified: body.notified ?? false,
      billNo: body.billNo ?? null,
      payment: isIdramPayment(body.payment) ? body.payment : null,
    };
  } catch {
    return { ok: false, reason: 'network' };
  }
}

/**
 * Where the request stands while the owner checks the payment. An approved one
 * carries the code, which is how the page unlocks without Telegram.
 */
export async function requestStatus(
  endpoint: string,
  token: string,
): Promise<{ status: RequestStatus; code: string | null }> {
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action: 'status', token }),
    });
    if (!response.ok) return { status: 'unknown', code: null };
    const body: { ok?: boolean; status?: RequestStatus; code?: string | null } =
      await response.json();
    if (!body.ok || !body.status) return { status: 'unknown', code: null };
    return { status: body.status, code: body.code ?? null };
  } catch {
    return { status: 'unknown', code: null };
  }
}
