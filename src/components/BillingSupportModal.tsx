/* © 2026 SampsonSystem's LLC. All Rights Reserved. Proprietary & Confidential Software. */
import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  ExternalLink,
  Globe,
  HelpCircle,
  KeyRound,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';

export interface BillingGuideStep {
  id: string;
  title: string;
  detail: string;
  linkLabel?: string;
  linkUrl?: string;
}

export interface BillingErrorGuide {
  id: string;
  codeLabel: string;
  aliases: string[];
  category: 'Cloud Billing Signup' | 'Payment Verification' | 'Maps Project Billing' | 'API Restrictions & Quota';
  title: string;
  summary: string;
  cause: string;
  steps: BillingGuideStep[];
  primaryAction?: {
    label: string;
    url: string;
  };
}

const BILLING_GUIDES: BillingErrorGuide[] = [
  {
    id: 'or-bacr2-59',
    codeLabel: 'OR_BACR2_59',
    aliases: ['OR_BACR2_59', 'OR-BACR2-59', 'BACR2_59', 'BILLING SETUP CAN'],
    category: 'Cloud Billing Signup',
    title: 'Google Cloud Billing Setup Blocked (OR_BACR2_59)',
    summary:
      'Google Payments automated risk and verification checks blocked creating a new Cloud billing account.',
    cause:
      'Common triggers include an unverified Google Payments alert, a prepaid or virtual card, an address mismatch with your bank statement, or VPN, proxy, or ad-blocker interference.',
    primaryAction: {
      label: 'Open Billing Appeal Form',
      url: 'https://support.google.com/cloud/contact/cloud_platform_suspensions',
    },
    steps: [
      {
        id: '59-1',
        title: 'Clear Google Payments verification alerts and past-due balances',
        detail:
          'Open Google Payments Center, check the Alerts bell in the top-right corner for any ID or card verification request, and verify your Legal/Billing address matches your bank statement character-for-character.',
        linkLabel: 'Google Payments Center',
        linkUrl: 'https://payments.google.com/',
      },
      {
        id: '59-2',
        title: 'Switch to a standard bank-issued credit or debit card',
        detail:
          'Google Cloud rejects most prepaid, gift, and temporary virtual cards. Use a regular bank card with international and recurring online transactions enabled and at least $2 available for the temporary verification hold.',
      },
      {
        id: '59-3',
        title: 'Retry in a clean Incognito window without VPN or script blockers',
        detail:
          'Disable VPNs, proxies, ad-blockers, and Brave Shields, then sign into only one Google account inside a private Chrome window. If you had multiple failed attempts, wait 24 hours before submitting again.',
      },
      {
        id: '59-4',
        title: 'Link an existing billing account or request manual review',
        detail:
          'Check Google Cloud Billing to see if an older billing account already exists under your profile. Otherwise, submit the official suspension and verification inquiry form so a billing specialist can manually unlock your account.',
        linkLabel: 'Google Cloud Billing',
        linkUrl: 'https://console.cloud.google.com/billing',
      },
    ],
  },
  {
    id: 'or-card-decline',
    codeLabel: 'OR_BACR2_34 / OR_BAOOC_15 / OR_ISC_03',
    aliases: ['OR_BACR2_34', 'OR_BAOOC_15', 'OR_ISC_03', 'CARD', 'PAYMENT'],
    category: 'Payment Verification',
    title: 'Card Authorization or Address Verification Failed',
    summary:
      'Your card issuer or Google Payments declined the billing verification authorization hold.',
    cause:
      'Mismatch between entered postal/street address and bank records, blocked international/recurring charges, or insufficient available balance for the temporary test charge.',
    primaryAction: {
      label: 'Check Google Payments',
      url: 'https://payments.google.com/',
    },
    steps: [
      {
        id: 'card-1',
        title: 'Match your bank statement address character-for-character',
        detail:
          'Update your billing street, apartment/unit number, and ZIP/postal code in Google Payments Center so it matches the exact format printed on your card statement.',
        linkLabel: 'Google Payments Center',
        linkUrl: 'https://payments.google.com/',
      },
      {
        id: 'card-2',
        title: 'Confirm international & recurring online billing with your bank',
        detail:
          'Ask your card issuer to allow international online charges and recurring Google Cloud merchant authorizations, or switch to another primary credit/debit card.',
      },
      {
        id: 'card-3',
        title: 'Retry billing linkage in Google Cloud Console',
        detail:
          'Once your card profile updates, open Google Cloud Console Billing to attach the payment method to your Maps project.',
        linkLabel: 'Enable Cloud Billing',
        linkUrl: 'https://console.cloud.google.com/project/_/billing/enable',
      },
    ],
  },
  {
    id: 'maps-only-restrictions',
    codeLabel: 'Maps-Only Key Restrictions',
    aliases: [
      'MAPSONLYRESTRICTIONS',
      'MAPS_ONLY',
      'MAPS-ONLY',
      'RESTRICT',
      'RESTRICTIONS',
      'HTTP_REFERRER',
      'REQUEST_DENIED',
      'GEMINI',
    ],
    category: 'API Restrictions & Quota',
    title: 'Lock an Existing API Key Strictly to Google Maps',
    summary:
      'Configure your existing Google Cloud API key with Website (HTTP referrer) and API restrictions so it can only load Google Maps in Stratum FPV and cannot invoke Gemini or other Cloud APIs.',
    cause:
      'Unrestricted project keys permit every enabled Cloud API from any origin. Combining Website referrer rules with a Maps-only API allowlist isolates this browser key safely.',
    primaryAction: {
      label: 'Edit Key in Cloud Credentials',
      url: 'https://console.cloud.google.com/google/maps-apis/credentials?utm_campaign=gmp_mcp_codeassist_v1_aistudio',
    },
    steps: [
      {
        id: 'mor-1',
        title: 'Confirm the key’s Google Cloud project has active Billing',
        detail:
          'Even for a strictly restricted key, Google Maps Platform requires an active Cloud Billing account attached to the project that owns the key.',
        linkLabel: 'Check Project Billing',
        linkUrl: 'https://console.cloud.google.com/project/_/billing/enable',
      },
      {
        id: 'mor-2',
        title: 'Set Application Restrictions → Websites (HTTP referrers)',
        detail:
          'Open the key in Google Cloud Credentials, select Websites under Application restrictions, and paste the exact referrer URLs listed below (including the trailing /*).',
        linkLabel: 'Open API Credentials',
        linkUrl:
          'https://console.cloud.google.com/google/maps-apis/credentials?utm_campaign=gmp_mcp_codeassist_v1_aistudio',
      },
      {
        id: 'mor-3',
        title: 'Set API Restrictions → Restrict key to Maps APIs only',
        detail:
          'Choose Restrict key, select Maps JavaScript API (required) plus optional Places API (New) and Elevation API, and make sure Generative Language API (Gemini) or other Cloud APIs stay unchecked.',
        linkLabel: 'API Restrictions Docs',
        linkUrl:
          'https://docs.cloud.google.com/api-keys/docs/add-restrictions-api-keys?utm_campaign=gmp_mcp_codeassist_v1_aistudio',
      },
      {
        id: 'mor-4',
        title: 'Save in AI Studio Secrets as VITE_GOOGLE_MAPS_API_KEY & retry',
        detail:
          'Keep GEMINI_API_KEY separate on the server. Paste your restricted Maps key into AI Studio Secrets → VITE_GOOGLE_MAPS_API_KEY, wait ~2 minutes for Cloud propagation, then click Retry Google Maps.',
      },
    ],
  },
  {
    id: 'billing-not-enabled',
    codeLabel: 'BillingNotEnabledMapError',
    aliases: [
      'BILLINGNOTENABLEDMAPERROR',
      'CLIENTBILLINGNOTENABLEDMAPERROR',
      'ENABLE BILLING',
      'GMP_GET_STARTED',
    ],
    category: 'Maps Project Billing',
    title: 'Google Cloud Project Billing Not Enabled',
    summary:
      'The Google Cloud project owning your Maps API key does not have an active billing account linked yet.',
    cause:
      'Google Maps Platform requires a linked Cloud Billing account on the project (even when usage falls within monthly free credit tiers) before Maps JS, Places, and Elevation services will respond.',
    primaryAction: {
      label: 'Enable Project Billing',
      url: 'https://console.cloud.google.com/project/_/billing/enable',
    },
    steps: [
      {
        id: 'bme-1',
        title: 'Link an active billing account to your Google Cloud project',
        detail:
          'Open the Google Cloud Billing enablement page, select the project that owns your Maps API key, and attach your active billing account.',
        linkLabel: 'Enable Billing in Cloud Console',
        linkUrl: 'https://console.cloud.google.com/project/_/billing/enable',
      },
      {
        id: 'bme-2',
        title: 'Verify required Google Maps Platform APIs are enabled',
        detail:
          'Ensure Maps JavaScript API (plus optional Places API (New) and Elevation API) are active in your project APIs & Services dashboard.',
        linkLabel: 'Google Cloud Credentials',
        linkUrl:
          'https://console.cloud.google.com/google/maps-apis/credentials?utm_campaign=gmp_mcp_codeassist_v1_aistudio',
      },
      {
        id: 'bme-3',
        title: 'Wait 2–3 minutes for propagation and retry loading the map',
        detail:
          'Billing linkage typically propagates within a couple of minutes. Click Retry Google Maps below to reload the satellite circuit builder without restarting the simulator.',
      },
    ],
  },
  {
    id: 'api-not-activated',
    codeLabel: 'ApiNotActivatedMapError / ApiTargetBlockedMapError',
    aliases: [
      'APINOTACTIVATEDMAPERROR',
      'APITARGETBLOCKEDMAPERROR',
      'API_NOT_ACTIVATED',
    ],
    category: 'API Restrictions & Quota',
    title: 'Maps API Not Enabled or Blocked by Key Scope',
    summary:
      'A requested Google Maps API is either disabled on your Cloud project or omitted from your API key restrictions.',
    cause:
      'The API key restricts target APIs without including Maps JavaScript API, Places API (New), or Elevation API. You can run Maps JavaScript API alone for manual gate building, or enable all three for search and elevation.',
    primaryAction: {
      label: 'Open API Credentials',
      url: 'https://console.cloud.google.com/google/maps-apis/credentials?utm_campaign=gmp_mcp_codeassist_v1_aistudio',
    },
    steps: [
      {
        id: 'api-1',
        title: 'Enable Maps JavaScript API (and optional Places / Elevation)',
        detail:
          'In Google Cloud Console under Google Maps Platform → APIs, enable Maps JavaScript API, and optionally Places API (New) and Elevation API.',
        linkLabel: 'Google Maps Get Started',
        linkUrl:
          'https://developers.google.com/maps/gmp-get-started?utm_campaign=gmp_mcp_codeassist_v1_aistudio',
      },
      {
        id: 'api-2',
        title: 'Match API Restrictions on your key to your chosen scope',
        detail:
          'Edit your key under Credentials → API restrictions. Include Maps JavaScript API at minimum; add Places API (New) and Elevation API if you want place search and terrain elevation profiles.',
        linkLabel: 'API Key Restrictions Guide',
        linkUrl:
          'https://docs.cloud.google.com/api-keys/docs/add-restrictions-api-keys?utm_campaign=gmp_mcp_codeassist_v1_aistudio',
      },
    ],
  },
  {
    id: 'referer-or-key',
    codeLabel: 'RefererNotAllowedMapError / InvalidKeyMapError',
    aliases: [
      'REFERERNOTALLOWEDMAPERROR',
      'INVALIDKEYMAPERROR',
      'EXPIREDKEYMAPERROR',
      'DELETEDAPIPROJECTMAPERROR',
      'AUTHFAILURE',
    ],
    category: 'API Restrictions & Quota',
    title: 'HTTP Referrer Mismatch or Invalid API Key',
    summary:
      'Your API key rejected requests from the current app URL or the key itself is expired or missing.',
    cause:
      'HTTP referrer allowlists on the key do not include your current Run/App origin URL, or VITE_GOOGLE_MAPS_API_KEY contains a typo or revoked key.',
    primaryAction: {
      label: 'Configure Key Restrictions',
      url: 'https://docs.cloud.google.com/api-keys/docs/add-restrictions-api-keys?utm_campaign=gmp_mcp_codeassist_v1_aistudio',
    },
    steps: [
      {
        id: 'ref-1',
        title: 'Add the current app domain to HTTP referrers',
        detail:
          'In Google Cloud Credentials, edit your API key and add your active preview/production origin (for example https://*.run.app/* and http://localhost:3000/* for local testing).',
        linkLabel: 'Open API Credentials',
        linkUrl:
          'https://console.cloud.google.com/google/maps-apis/credentials?utm_campaign=gmp_mcp_codeassist_v1_aistudio',
      },
      {
        id: 'ref-2',
        title: 'Confirm the active key value in environment secrets',
        detail:
          'Ensure VITE_GOOGLE_MAPS_API_KEY matches an active, non-deleted Google Cloud project key, then click Retry Google Maps.',
      },
    ],
  },
  {
    id: 'over-quota',
    codeLabel: 'OverQuotaMapError / OVER_QUERY_LIMIT',
    aliases: [
      'OVERQUOTAMAPERROR',
      'OVER_QUERY_LIMIT',
      'QUOTAEXCEEDEDERROR',
      'RESOURCE_EXHAUSTED',
    ],
    category: 'API Restrictions & Quota',
    title: 'API Rate Limit or Daily Quota Reached',
    summary:
      'Requests to Google Maps Platform exceeded the configured per-minute or daily quota cap on your Cloud project.',
    cause:
      'Strict custom daily quotas in Google Cloud Quotas or temporary request bursts during place search and elevation sampling.',
    primaryAction: {
      label: 'Review Maps Get Started Docs',
      url: 'https://developers.google.com/maps/gmp-get-started?utm_campaign=gmp_mcp_codeassist_v1_aistudio',
    },
    steps: [
      {
        id: 'q-1',
        title: 'Check Google Cloud API Quotas for throttling caps',
        detail:
          'Verify in Google Cloud Console that custom daily request caps for Maps JavaScript API, Places API (New), or Elevation API are not set too low.',
        linkLabel: 'Open Cloud Console',
        linkUrl: 'https://console.cloud.google.com/google/maps-apis/quotas',
      },
      {
        id: 'q-2',
        title: 'Confirm billing account status is active',
        detail:
          'Accounts with paused or overdue billing automatically drop into strict quota limits until payment clears.',
        linkLabel: 'Google Cloud Billing',
        linkUrl: 'https://console.cloud.google.com/billing',
      },
    ],
  },
  {
    id: 'offline-network',
    codeLabel: 'OfflineFallback / LoadError',
    aliases: ['OFFLINEFALLBACK', 'OFFLINE', 'LOADERROR', 'NETWORK', 'DISCONNECTED'],
    category: 'API Restrictions & Quota',
    title: 'Offline Mode or Google Maps Connection Interrupted',
    summary:
      'Your browser is offline or the Google Maps script could not reach Google servers, so Stratum FPV switched to local fallback mode.',
    cause:
      'Wi-Fi/cellular disconnection, firewall or script-blocker interference blocking maps.googleapis.com, or transient network drop.',
    steps: [
      {
        id: 'off-1',
        title: 'Fly Championship Arenas or saved local circuits offline',
        detail:
          'All built-in Championship Arenas and previously saved custom circuits stay cached locally and launch immediately without internet access.',
      },
      {
        id: 'off-2',
        title: 'Check browser connectivity and script blockers',
        detail:
          'Ensure your device is online and allow maps.googleapis.com if an ad-blocker or corporate firewall is blocking third-party map scripts.',
      },
      {
        id: 'off-3',
        title: 'Reconnect and click Retry Google Maps',
        detail:
          'Once your connection returns, Stratum FPV automatically clears transient network fallback errors, or you can click Retry Google Maps below.',
      },
    ],
  },
];

function matchGuideForQuery(rawQuery: string): BillingErrorGuide | null {
  const normalized = rawQuery.trim().toUpperCase();
  if (!normalized) return null;
  for (const guide of BILLING_GUIDES) {
    if (
      guide.codeLabel.toUpperCase().includes(normalized) ||
      guide.aliases.some(
        (alias) =>
          normalized.includes(alias.toUpperCase()) ||
          alias.toUpperCase().includes(normalized)
      )
    ) {
      return guide;
    }
  }
  return null;
}

interface BillingSupportModalProps {
  initialCode?: string | null;
  onRetryMaps?: () => void;
  onClose: () => void;
}

export const BillingSupportModal: React.FC<BillingSupportModalProps> = ({
  initialCode,
  onRetryMaps,
  onClose,
}) => {
  const initialGuide = useMemo(
    () =>
      (initialCode && matchGuideForQuery(initialCode)) || BILLING_GUIDES[0],
    [initialCode]
  );

  const [selectedGuideId, setSelectedGuideId] = useState<string>(
    initialGuide.id
  );
  const [codeQuery, setCodeQuery] = useState<string>(initialCode ?? '');
  const [completedStepIds, setCompletedStepIds] = useState<Record<string, boolean>>({});
  const [copiedReferrerId, setCopiedReferrerId] = useState<string | null>(null);

  const referrerPatterns = useMemo(() => {
    const activeOrigin =
      typeof window !== 'undefined' && window.location?.origin
        ? `${window.location.origin}/*`
        : null;
    const candidates: Array<{ id: string; label: string; pattern: string }> = [
      ...(activeOrigin
        ? [{ id: 'active-origin', label: 'Current App Origin', pattern: activeOrigin }]
        : []),
      {
        id: 'dev-preview',
        label: 'AI Studio Dev Preview',
        pattern: 'https://ais-dev-66c2mdwbtqg4nlwlno65dp-911966608413.us-east1.run.app/*',
      },
      {
        id: 'shared-preview',
        label: 'AI Studio Shared App',
        pattern: 'https://ais-pre-66c2mdwbtqg4nlwlno65dp-911966608413.us-east1.run.app/*',
      },
      {
        id: 'localhost',
        label: 'Local Development',
        pattern: 'http://localhost:3000/*',
      },
    ];
    const seen = new Set<string>();
    return candidates.filter((item) => {
      if (seen.has(item.pattern)) return false;
      seen.add(item.pattern);
      return true;
    });
  }, []);

  const handleCopyReferrer = async (id: string, pattern: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(pattern);
      } else {
        const ta = document.createElement('textarea');
        ta.value = pattern;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopiedReferrerId(id);
      window.setTimeout(() => {
        setCopiedReferrerId((prev) => (prev === id ? null : prev));
      }, 2000);
    } catch {
      // Clipboard blocked by browser policy; text remains selectable
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [onClose]);

  const matchedFromSearch = useMemo(
    () => (codeQuery.trim() ? matchGuideForQuery(codeQuery) : null),
    [codeQuery]
  );

  const activeGuide = useMemo(() => {
    if (matchedFromSearch) return matchedFromSearch;
    return (
      BILLING_GUIDES.find((g) => g.id === selectedGuideId) ?? BILLING_GUIDES[0]
    );
  }, [matchedFromSearch, selectedGuideId]);

  const showRestrictionToolbox =
    activeGuide.id === 'maps-only-restrictions' ||
    activeGuide.id === 'referer-or-key' ||
    activeGuide.id === 'api-not-activated';

  const hasUnrecognizedQuery =
    codeQuery.trim().length >= 3 && matchedFromSearch === null;

  const toggleStep = (stepId: string) => {
    setCompletedStepIds((prev) => ({
      ...prev,
      [stepId]: !prev[stepId],
    }));
  };

  const completedCount = activeGuide.steps.filter(
    (s) => completedStepIds[s.id]
  ).length;

  return (
    <div
      data-gp-scope="true"
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3 sm:p-6 safe-inset-container"
      role="dialog"
      aria-modal="true"
      aria-labelledby="billing-support-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-4xl max-h-[92dvh] rounded-xl bg-zinc-950 border border-zinc-800 flex flex-col overflow-hidden">
        {/* Top Modal Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-4 border-b border-zinc-800 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-400 shrink-0">
              <CreditCard className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="billing-support-title"
                className="text-base sm:text-lg font-display font-bold text-white truncate"
              >
                Google Cloud Billing &amp; Key Restriction Guide
              </h2>
              <p className="text-xs text-zinc-400 truncate">
                Resolve Cloud billing codes or restrict an existing API key strictly to Google Maps.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close billing support guide"
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[44px] sm:min-h-0 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-semibold text-zinc-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <X className="w-4 h-4" />
            <span>Close</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {/* Error Code Lookup & Quick Selector */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={codeQuery}
                  onChange={(e) => {
                    const val = e.target.value;
                    setCodeQuery(val);
                    const hit = matchGuideForQuery(val);
                    if (hit) setSelectedGuideId(hit.id);
                  }}
                  placeholder="Enter or paste error code (e.g., OR_BACR2_59, BillingNotEnabledMapError)..."
                  aria-label="Search Google Cloud or Maps error code"
                  className="w-full pl-9 pr-9 py-2.5 min-h-[44px] bg-zinc-900 border border-zinc-800 rounded-lg text-xs sm:text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-amber-500 font-mono-tabular"
                />
                {codeQuery && (
                  <button
                    type="button"
                    onClick={() => setCodeQuery('')}
                    aria-label="Clear error code search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-zinc-400 hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {onRetryMaps && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onRetryMaps();
                  }}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 font-display font-bold text-xs sm:text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Retry Google Maps</span>
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {BILLING_GUIDES.map((guide) => {
                const isActive = activeGuide.id === guide.id && !hasUnrecognizedQuery;
                return (
                  <button
                    key={guide.id}
                    type="button"
                    onClick={() => {
                      setCodeQuery('');
                      setSelectedGuideId(guide.id);
                    }}
                    className={`px-3 py-2 min-h-[40px] rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 font-mono-tabular border ${
                      isActive
                        ? 'bg-amber-500/15 border-amber-500 text-amber-300'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:bg-zinc-800 hover:text-white'
                    }`}
                  >
                    {guide.codeLabel}
                  </button>
                );
              })}
            </div>
          </div>

          {hasUnrecognizedQuery && (
            <div className="p-4 rounded-xl bg-zinc-900 border border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <HelpCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div className="text-xs text-zinc-300 space-y-1">
                  <div className="font-semibold text-white">
                    No exact match for{' '}
                    <span className="font-mono-tabular text-amber-400">
                      {codeQuery.trim()}
                    </span>
                  </div>
                  <p className="text-zinc-400">
                    For <span className="font-mono-tabular text-zinc-200">OR_*</span> Google Payments errors, use the{' '}
                    <span className="text-zinc-200">OR_BACR2_59</span> checklist below or submit the Cloud Billing appeal form directly.
                  </p>
                </div>
              </div>
              <a
                href="https://support.google.com/cloud/contact/cloud_platform_suspensions"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[44px] rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-xs font-semibold text-zinc-100 whitespace-nowrap shrink-0"
              >
                <span>Open Billing Appeal Form</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          )}

          {/* Active Error Diagnostic Summary & How to Fix Guide */}
          <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-4 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-zinc-800">
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                  <span>{activeGuide.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular text-amber-400">
                    {activeGuide.codeLabel}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular text-zinc-300">
                    {completedCount}/{activeGuide.steps.length} steps checked
                  </span>
                </div>
                <h3 className="text-base sm:text-lg font-display font-bold text-white">
                  {activeGuide.title}
                </h3>
                <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                  {activeGuide.summary}
                </p>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  <span className="text-zinc-200 font-semibold">Why it happens: </span>
                  {activeGuide.cause}
                </p>
              </div>

              {activeGuide.primaryAction && (
                <a
                  href={activeGuide.primaryAction.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0"
                >
                  <span>{activeGuide.primaryAction.label}</span>
                  <ExternalLink className="w-3.5 h-3.5 text-amber-400" />
                </a>
              )}
            </div>

            {/* Step-by-Step How to Fix Guide */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs sm:text-sm font-display font-bold text-white">
                  <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>How to Fix</span>
                </div>
                {completedCount === activeGuide.steps.length && (
                  <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-400">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>All steps reviewed</span>
                  </div>
                )}
              </div>

              <ol className="divide-y divide-zinc-800/80">
                {activeGuide.steps.map((step, index) => {
                  const done = Boolean(completedStepIds[step.id]);
                  return (
                    <li key={step.id} className="py-3.5 first:pt-1 last:pb-1">
                      <div className="flex items-start gap-3">
                        <button
                          type="button"
                          onClick={() => toggleStep(step.id)}
                          aria-pressed={done}
                          aria-label={`Mark step ${index + 1} completed`}
                          className={`mt-0.5 w-6 h-6 min-w-[24px] rounded-md border flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                            done
                              ? 'bg-emerald-500 border-emerald-400 text-zinc-950'
                              : 'bg-zinc-950 border-zinc-700 text-zinc-400 hover:border-amber-500 hover:text-amber-400'
                          }`}
                        >
                          {done ? (
                            <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                          ) : (
                            <span className="text-[11px] font-mono-tabular font-semibold">
                              {index + 1}
                            </span>
                          )}
                        </button>

                        <div className="flex-1 min-w-0 space-y-1">
                          <div
                            className={`text-xs sm:text-sm font-semibold ${
                              done ? 'text-zinc-400 line-through' : 'text-white'
                            }`}
                          >
                            {step.title}
                          </div>
                          <p className="text-xs text-zinc-400 leading-relaxed">
                            {step.detail}
                          </p>
                          {step.linkUrl && step.linkLabel && (
                            <div className="pt-1">
                              <a
                                href={step.linkUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-400 hover:text-amber-300 underline"
                              >
                                <span>{step.linkLabel}</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            </div>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>

            {showRestrictionToolbox && (
              <div className="pt-5 border-t border-zinc-800 space-y-4">
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 text-xs sm:text-sm font-display font-bold text-white">
                    <Globe className="w-4 h-4 text-cyan-400 shrink-0" />
                    <span>Website (HTTP Referrer) Allowlist</span>
                  </div>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    Under <span className="text-zinc-200">Application restrictions → Websites</span>, add these exact patterns so your key only works in Stratum FPV:
                  </p>
                  <div className="divide-y divide-zinc-800/80 border border-zinc-800 rounded-lg bg-zinc-950">
                    {referrerPatterns.map((item) => {
                      const isCopied = copiedReferrerId === item.id;
                      return (
                        <div
                          key={item.id}
                          className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-3 py-2.5"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="text-[11px] font-medium text-zinc-400">
                              {item.label}
                            </div>
                            <div className="text-xs font-mono-tabular text-zinc-100 break-all select-all">
                              {item.pattern}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              void handleCopyReferrer(item.id, item.pattern)
                            }
                            className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-md border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                              isCopied
                                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                                : 'bg-zinc-900 hover:bg-zinc-800 border-zinc-700 text-zinc-200'
                            }`}
                          >
                            {isCopied ? (
                              <>
                                <Check className="w-3.5 h-3.5" />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2 pt-1">
                  <div className="flex items-center gap-2 text-xs sm:text-sm font-display font-bold text-white">
                    <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>API Restrictions Allowlist (Google Maps Only)</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-lg bg-zinc-950 border border-zinc-800 space-y-1">
                      <div className="font-semibold text-amber-300">
                        Recommended Full Builder Scope
                      </div>
                      <p className="text-zinc-400 leading-relaxed">
                        Allow <span className="text-zinc-200">Maps JavaScript API</span>,{' '}
                        <span className="text-zinc-200">Places API (New)</span>, and{' '}
                        <span className="text-zinc-200">Elevation API</span>.
                      </p>
                    </div>
                    <div className="p-3 rounded-lg bg-zinc-950 border border-zinc-800 space-y-1">
                      <div className="font-semibold text-cyan-300">
                        Minimal Map-Only Scope
                      </div>
                      <p className="text-zinc-400 leading-relaxed">
                        Allow <span className="text-zinc-200">Maps JavaScript API</span> only. Satellite map, gate clicks, Auto-Loop, and 3D racing stay active; search and elevation fall back cleanly.
                      </p>
                    </div>
                  </div>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    <span className="text-zinc-200 font-semibold">Secret isolation: </span>
                    Leave <span className="text-zinc-200">Generative Language API</span> (Gemini) unchecked on this key and store it only in AI Studio <span className="font-mono-tabular text-zinc-200">Secrets → VITE_GOOGLE_MAPS_API_KEY</span>.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Direct Console & Support Shortcuts */}
          <div className="pt-1 flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-400">
            <div className="flex flex-wrap items-center gap-4">
              <a
                href="https://console.cloud.google.com/project/_/billing/enable"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-zinc-300 hover:text-amber-400 transition-colors"
              >
                <CreditCard className="w-3.5 h-3.5 text-amber-400" />
                <span>Enable Cloud Billing</span>
                <ExternalLink className="w-3 h-3" />
              </a>
              <a
                href="https://payments.google.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-zinc-300 hover:text-amber-400 transition-colors"
              >
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                <span>Google Payments Alerts</span>
                <ExternalLink className="w-3 h-3" />
              </a>
              <a
                href="https://console.cloud.google.com/google/maps-apis/credentials?utm_campaign=gmp_mcp_codeassist_v1_aistudio"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-zinc-300 hover:text-amber-400 transition-colors"
              >
                <KeyRound className="w-3.5 h-3.5 text-cyan-400" />
                <span>Maps API Credentials</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] sm:min-h-0 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-semibold text-zinc-200 cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Return to Circuit Builder</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
