import { PIXEL_CONFIG } from '@/config/pixels';

const DEFAULT_PRODUCT = {
  contentId: 'magnetic-gym-bag',
  contentName: 'Magnetic Gym Bag',
  priceDa: 3500,
  currency: 'DZD',
} as const;

let viewContentTracked = false;
let initiateCheckoutTracked = false;
const trackedOrderNumbers = new Set<string>();
let lastClickButtonAt = 0;

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof document !== 'undefined';
}

function loadTikTokPixel(pixelId: string): void {
  if (!isBrowser() || !pixelId) return;

  window.__lianaPixelsInitialized = window.__lianaPixelsInitialized || {};
  if (window.__lianaPixelsInitialized.tiktok === pixelId) return;
  window.__lianaPixelsInitialized.tiktok = pixelId;

  (function (w: Window, d: Document, t: 'ttq') {
    w.TiktokAnalyticsObject = t;
    const win = w as unknown as Record<string, unknown>;
    const ttq = (win[t] = (win[t] as Record<string, unknown>) || []) as unknown as {
      methods: string[];
      setAndDefer: (obj: Record<string, unknown>, method: string) => void;
      instance: (id: string) => unknown;
      load: (id: string, opts?: Record<string, unknown>) => void;
      page: () => void;
      push: (...args: unknown[]) => number;
      _i?: Record<string, unknown[] & { _u?: string }>;
      _t?: Record<string, number>;
      _o?: Record<string, Record<string, unknown>>;
    };

    ttq.methods = [
      'page',
      'track',
      'identify',
      'instances',
      'debug',
      'on',
      'off',
      'once',
      'ready',
      'alias',
      'group',
      'enableCookie',
      'disableCookie',
      'holdConsent',
      'revokeConsent',
      'grantConsent',
    ];

    ttq.setAndDefer = function (obj: Record<string, unknown>, method: string) {
      obj[method] = function (...args: unknown[]) {
        ttq.push([method, ...args]);
      };
    };

    for (let i = 0; i < ttq.methods.length; i += 1) {
      ttq.setAndDefer(ttq as unknown as Record<string, unknown>, ttq.methods[i]);
    }

    ttq.instance = function (id: string) {
      const inst = (ttq._i && ttq._i[id]) || [];
      for (let i = 0; i < ttq.methods.length; i += 1) {
        ttq.setAndDefer(inst as unknown as Record<string, unknown>, ttq.methods[i]);
      }
      return inst;
    };

    ttq.load = function (id: string, opts?: Record<string, unknown>) {
      const scriptUrl = 'https://analytics.tiktok.com/i18n/pixel/events.js';
      ttq._i = ttq._i || {};
      ttq._i[id] = [];
      ttq._i[id]._u = scriptUrl;
      ttq._t = ttq._t || {};
      ttq._t[id] = Date.now();
      ttq._o = ttq._o || {};
      ttq._o[id] = opts || {};

      const script = d.createElement('script');
      script.type = 'text/javascript';
      script.async = true;
      script.src = `${scriptUrl}?sdkid=${encodeURIComponent(id)}&lib=${t}`;
      const firstScript = d.getElementsByTagName('script')[0];
      if (firstScript?.parentNode) {
        firstScript.parentNode.insertBefore(script, firstScript);
      } else {
        d.head.appendChild(script);
      }
    };
  })(window, document, 'ttq');

  window.ttq?.load?.(pixelId);
  window.ttq?.page?.();
}

function loadMetaPixel(pixelId: string): void {
  if (!isBrowser() || !pixelId) return;

  window.__lianaPixelsInitialized = window.__lianaPixelsInitialized || {};
  if (window.__lianaPixelsInitialized.meta === pixelId) return;
  window.__lianaPixelsInitialized.meta = pixelId;

  if (!window.fbq) {
    const fbqFn: NonNullable<Window['fbq']> = function (...args: unknown[]) {
      if (fbqFn.callMethod) {
        fbqFn.callMethod(...args);
      } else {
        fbqFn.queue?.push(args);
      }
    };
    if (!window._fbq) window._fbq = fbqFn;
    fbqFn.push = fbqFn;
    fbqFn.loaded = true;
    fbqFn.version = '2.0';
    fbqFn.queue = [];
    window.fbq = fbqFn;

    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://connect.facebook.net/en_US/fbevents.js';
    const firstScript = document.getElementsByTagName('script')[0];
    if (firstScript?.parentNode) {
      firstScript.parentNode.insertBefore(script, firstScript);
    } else {
      document.head.appendChild(script);
    }
  }

  window.fbq('init', pixelId);
  window.fbq('track', 'PageView');
}

/**
 * Initializes configured advertising pixels globally once and fires PageView.
 * Silently does nothing when no Pixel ID is configured.
 */
export function initPixels(): void {
  if (PIXEL_CONFIG.tiktokPixelId) {
    loadTikTokPixel(PIXEL_CONFIG.tiktokPixelId);
  }
  if (PIXEL_CONFIG.metaPixelId) {
    loadMetaPixel(PIXEL_CONFIG.metaPixelId);
  }
}

export function trackViewContent(options?: {
  contentId?: string;
  contentName?: string;
  value?: number;
}): void {
  if (viewContentTracked) return;
  viewContentTracked = true;

  const contentId = options?.contentId || DEFAULT_PRODUCT.contentId;
  const contentName = options?.contentName || DEFAULT_PRODUCT.contentName;
  const value = options?.value ?? DEFAULT_PRODUCT.priceDa;

  if (PIXEL_CONFIG.tiktokPixelId && window.ttq?.track) {
    window.ttq.track('ViewContent', {
      content_id: contentId,
      content_type: 'product',
      content_name: contentName,
      value,
      currency: DEFAULT_PRODUCT.currency,
      contents: [
        {
          content_id: contentId,
          content_name: contentName,
          price: value,
          quantity: 1,
        },
      ],
    });
  }

  if (PIXEL_CONFIG.metaPixelId && window.fbq) {
    window.fbq('track', 'ViewContent', {
      content_ids: [contentId],
      content_name: contentName,
      content_type: 'product',
      value,
      currency: DEFAULT_PRODUCT.currency,
    });
  }
}

export function trackClickButton(sourceLabel = 'order_cta'): void {
  const now = Date.now();
  if (now - lastClickButtonAt < 500) return;
  lastClickButtonAt = now;

  if (PIXEL_CONFIG.tiktokPixelId && window.ttq?.track) {
    window.ttq.track('ClickButton', {
      content_id: DEFAULT_PRODUCT.contentId,
      content_name: DEFAULT_PRODUCT.contentName,
      value: DEFAULT_PRODUCT.priceDa,
      currency: DEFAULT_PRODUCT.currency,
      description: sourceLabel,
    });
  }

  if (PIXEL_CONFIG.metaPixelId && window.fbq) {
    window.fbq('trackCustom', 'ClickButton', {
      content_ids: [DEFAULT_PRODUCT.contentId],
      content_name: DEFAULT_PRODUCT.contentName,
      button_source: sourceLabel,
    });
  }
}

export function trackInitiateCheckout(quantity = 1, value: number = DEFAULT_PRODUCT.priceDa): void {
  if (initiateCheckoutTracked) return;
  initiateCheckoutTracked = true;

  if (PIXEL_CONFIG.tiktokPixelId && window.ttq?.track) {
    window.ttq.track('InitiateCheckout', {
      content_id: DEFAULT_PRODUCT.contentId,
      content_type: 'product',
      content_name: DEFAULT_PRODUCT.contentName,
      quantity,
      value,
      currency: DEFAULT_PRODUCT.currency,
      contents: [
        {
          content_id: DEFAULT_PRODUCT.contentId,
          content_name: DEFAULT_PRODUCT.contentName,
          price: DEFAULT_PRODUCT.priceDa,
          quantity,
        },
      ],
    });
  }

  if (PIXEL_CONFIG.metaPixelId && window.fbq) {
    window.fbq('track', 'InitiateCheckout', {
      content_ids: [DEFAULT_PRODUCT.contentId],
      content_name: DEFAULT_PRODUCT.contentName,
      content_type: 'product',
      num_items: quantity,
      value,
      currency: DEFAULT_PRODUCT.currency,
    });
  }
}

export function trackPlaceAnOrder(params: {
  orderNumber: string;
  value: number;
  quantity: number;
  contentId?: string;
  contentName?: string;
  unitPrice?: number;
}): void {
  if (trackedOrderNumbers.has(params.orderNumber)) return;
  trackedOrderNumbers.add(params.orderNumber);

  const contentId = params.contentId || DEFAULT_PRODUCT.contentId;
  const contentName = params.contentName || DEFAULT_PRODUCT.contentName;
  const unitPrice = params.unitPrice ?? DEFAULT_PRODUCT.priceDa;

  if (PIXEL_CONFIG.tiktokPixelId && window.ttq?.track) {
    window.ttq.track('PlaceAnOrder', {
      content_id: contentId,
      content_type: 'product',
      content_name: contentName,
      value: params.value,
      currency: DEFAULT_PRODUCT.currency,
      quantity: params.quantity,
      contents: [
        {
          content_id: contentId,
          content_name: contentName,
          price: unitPrice,
          quantity: params.quantity,
        },
      ],
    });
  }

  if (PIXEL_CONFIG.metaPixelId && window.fbq) {
    window.fbq('track', 'Purchase', {
      content_ids: [contentId],
      content_name: contentName,
      content_type: 'product',
      value: params.value,
      currency: DEFAULT_PRODUCT.currency,
      num_items: params.quantity,
    });
  }
}
