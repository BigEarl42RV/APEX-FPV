/* © 2026 SampsonSystem's LLC. All Rights Reserved. Proprietary & Confidential Software. */

export type MapsErrorKind = 'none' | 'billing' | 'auth' | 'quota' | 'network';

export interface MapsErrorState {
  kind: MapsErrorKind;
  code: string | null;
  message: string;
  occurredAt: number;
}

export const EMPTY_MAPS_ERROR: MapsErrorState = {
  kind: 'none',
  code: null,
  message: '',
  occurredAt: 0,
};

export const MAPS_ERROR_EVENT = 'gmp-map-error';

const KNOWN_MAPS_ERROR_CODES = [
  'BillingNotEnabledMapError',
  'ClientBillingNotEnabledMapError',
  'ApiNotActivatedMapError',
  'ApiTargetBlockedMapError',
  'RefererNotAllowedMapError',
  'InvalidKeyMapError',
  'ExpiredKeyMapError',
  'DeletedApiProjectMapError',
  'UnauthorizedURLForClientIdMapError',
  'ApiProjectMapError',
  'OverQuotaMapError',
  'QuotaExceededError',
  'OVER_QUERY_LIMIT',
  'RESOURCE_EXHAUSTED',
  'REQUEST_DENIED',
] as const;

let latestMapsError: MapsErrorState = EMPTY_MAPS_ERROR;

function extractRawErrorText(errOrMessage: unknown): string {
  return errOrMessage instanceof Error
    ? `${errOrMessage.name} ${errOrMessage.message}`
    : String(errOrMessage ?? '');
}

export function isSubServiceScopeBlockError(errOrMessage: unknown): boolean {
  const raw = extractRawErrorText(errOrMessage);
  if (!raw) return false;
  return (
    raw.includes('ApiTargetBlockedMapError') ||
    raw.includes('ApiNotActivatedMapError') ||
    raw.includes('REQUEST_DENIED') ||
    raw.toLowerCase().includes('not authorized to use this service or api') ||
    raw.toLowerCase().includes('api key is not authorized')
  );
}

export function hasRecognizedMapsErrorSignal(raw: string): boolean {
  if (!raw) return false;
  if (
    raw.includes('You must enable Billing on the Google Cloud Project') ||
    raw.includes('console.cloud.google.com/project/_/billing/enable') ||
    raw.toLowerCase().includes('not authorized to use this service or api')
  ) {
    return true;
  }
  return KNOWN_MAPS_ERROR_CODES.some((code) => raw.includes(code));
}

export function classifyMapsError(errOrMessage: unknown): MapsErrorState {
  const raw = extractRawErrorText(errOrMessage);
  const now = Date.now();

  if (
    raw.includes('BillingNotEnabledMapError') ||
    raw.includes('ClientBillingNotEnabledMapError') ||
    raw.includes('You must enable Billing on the Google Cloud Project') ||
    raw.includes('console.cloud.google.com/project/_/billing/enable')
  ) {
    return {
      kind: 'billing',
      code: raw.includes('ClientBillingNotEnabledMapError')
        ? 'ClientBillingNotEnabledMapError'
        : 'BillingNotEnabledMapError',
      message:
        'Google Cloud Billing is not enabled on the project associated with your Google Maps Platform API key.',
      occurredAt: now,
    };
  }

  if (
    raw.includes('OverQuotaMapError') ||
    raw.includes('QuotaExceededError') ||
    raw.includes('OVER_QUERY_LIMIT') ||
    raw.includes('RESOURCE_EXHAUSTED') ||
    /\b429\b/.test(raw)
  ) {
    return {
      kind: 'quota',
      code: raw.includes('OVER_QUERY_LIMIT')
        ? 'OVER_QUERY_LIMIT'
        : 'OverQuotaMapError',
      message:
        'Unable to load map or route data right now. Please check your network connection or Google Cloud API quota.',
      occurredAt: now,
    };
  }

  if (
    raw.includes('REQUEST_DENIED') ||
    raw.toLowerCase().includes('not authorized to use this service or api') ||
    raw.toLowerCase().includes('api key is not authorized')
  ) {
    return {
      kind: 'auth',
      code: 'ApiTargetBlockedMapError',
      message:
        'This API key’s API restrictions do not permit the requested Google Maps service.',
      occurredAt: now,
    };
  }

  const authCode =
    KNOWN_MAPS_ERROR_CODES.find(
      (c) =>
        raw.includes(c) &&
        c !== 'OverQuotaMapError' &&
        c !== 'QuotaExceededError' &&
        c !== 'OVER_QUERY_LIMIT' &&
        c !== 'RESOURCE_EXHAUSTED' &&
        c !== 'REQUEST_DENIED'
    ) ?? null;

  if (
    authCode ||
    raw.includes('AUTH_FAILURE') ||
    raw.includes('gm_authFailure')
  ) {
    return {
      kind: 'auth',
      code: authCode ?? 'AuthFailure',
      message:
        'Google Maps Platform rejected the current API key, enabled API list, or referrer restriction.',
      occurredAt: now,
    };
  }

  if (raw.trim().length > 0) {
    return {
      kind: 'network',
      code: 'LoadError',
      message:
        'Unable to load Google Maps right now. Verify network connectivity and API configuration.',
      occurredAt: now,
    };
  }

  return EMPTY_MAPS_ERROR;
}

export function publishMapsError(next: MapsErrorState): void {
  if (next.kind === 'none') return;

  // Preserve a specific billing or named auth error when gm_authFailure fires right after console.error
  if (
    next.code === 'AuthFailure' &&
    latestMapsError.kind !== 'none' &&
    latestMapsError.code !== 'AuthFailure' &&
    Date.now() - latestMapsError.occurredAt < 2500
  ) {
    return;
  }

  latestMapsError = next;
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent<MapsErrorState>(MAPS_ERROR_EVENT, { detail: next })
    );
  }
}

export function clearMapsError(): void {
  latestMapsError = EMPTY_MAPS_ERROR;
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent<MapsErrorState>(MAPS_ERROR_EVENT, {
        detail: EMPTY_MAPS_ERROR,
      })
    );
  }
}

export function getLatestMapsError(): MapsErrorState {
  return latestMapsError;
}

export function subscribeMapsErrors(
  listener: (state: MapsErrorState) => void
): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = (ev: Event) => {
    const custom = ev as CustomEvent<MapsErrorState>;
    listener(custom.detail ?? latestMapsError);
  };
  window.addEventListener(MAPS_ERROR_EVENT, handler);
  return () => window.removeEventListener(MAPS_ERROR_EVENT, handler);
}
