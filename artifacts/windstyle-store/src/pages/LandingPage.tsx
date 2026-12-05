import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  Camera,
  Check,
  ChevronDown,
  Clock,
  Magnet,
  MapPin,
  PackageCheck,
  Play,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
  Zap,
} from 'lucide-react';
import {
  DeliveryType,
  EventInputName,
  type DeliveryRate,
  type Order,
  getGetProductQueryKey,
  getListDeliveryRatesQueryKey,
  useCreateEvent,
  useCreateOrder,
  useGetProduct,
  useListDeliveryRates,
} from '@workspace/api-client-react';
import {
  BAG_IMAGES,
  COPY,
  DEFAULT_PRICE_DA,
  FALLBACK_DELIVERY_RATES,
  HERO_MEDIA_CONFIG,
  PRODUCT_SLUG,
  type Lang,
} from '@/data/landing-content';
import {
  trackClickButton,
  trackInitiateCheckout,
  trackPlaceAnOrder,
  trackViewContent,
} from '@/lib/tracking';

const ALGERIAN_PHONE_REGEX = /^(?:\+?213|0)(?:5|6|7)\d{8}$/;

function formatPrice(value: number, lang: Lang): string {
  const formatted = new Intl.NumberFormat('fr-DZ').format(value);
  return lang === 'ar' ? `${formatted} دج` : `${formatted} DA`;
}

function getAttributionParams(): { source: string; campaign: string | null } {
  if (typeof window === 'undefined') return { source: 'landing', campaign: null };
  const params = new URLSearchParams(window.location.search);
  const utmSource = params.get('utm_source')?.trim();
  const utmCampaign = params.get('utm_campaign')?.trim() || null;
  return {
    source: utmSource || (params.get('ttclid') ? 'tiktok' : params.get('fbclid') ? 'meta' : 'landing'),
    campaign: utmCampaign,
  };
}

export function LandingPage() {
  const [lang, setLang] = useState<Lang>('ar');
  const [selectedImage, setSelectedImage] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [deliveryType, setDeliveryType] = useState<DeliveryType>(DeliveryType.home);
  const [wilayaCode, setWilayaCode] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [submittedOrder, setSubmittedOrder] = useState<Order | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [isOrderFormVisible, setIsOrderFormVisible] = useState(false);

  const [form, setForm] = useState({
    customerName: '',
    phone: '',
    commune: '',
    address: '',
    notes: '',
    consent: true,
  });

  const orderSectionRef = useRef<HTMLElement | null>(null);
  const checkoutStartedSentRef = useRef(false);
  const viewTrackedRef = useRef(false);

  const t = COPY[lang];
  const attribution = useMemo(() => getAttributionParams(), []);

  const { data: product } = useGetProduct(PRODUCT_SLUG, {
    query: {
      queryKey: getGetProductQueryKey(PRODUCT_SLUG),
      retry: 1,
    },
  });

  const { data: apiRates } = useListDeliveryRates({
    query: {
      queryKey: getListDeliveryRatesQueryKey(),
      retry: 1,
    },
  });

  const orderMutation = useCreateOrder();
  const trackEvent = useCreateEvent();

  const rates = apiRates && apiRates.length > 0 ? apiRates : FALLBACK_DELIVERY_RATES;
  const unitPrice = product?.priceDa ?? DEFAULT_PRICE_DA;
  const productImages = [...BAG_IMAGES];

  const selectedRate = useMemo<DeliveryRate | undefined>(
    () => rates.find((r) => r.wilayaCode === wilayaCode),
    [rates, wilayaCode],
  );

  const deliveryFee = selectedRate
    ? deliveryType === DeliveryType.home
      ? selectedRate.homeDeliveryDa
      : selectedRate.bureauDeliveryDa
    : 0;

  const subtotal = unitPrice * quantity;
  const total = subtotal + deliveryFee;

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.title = t.pageTitle;
  }, [lang, t.pageTitle]);

  useEffect(() => {
    if (viewTrackedRef.current) return;
    viewTrackedRef.current = true;

    trackViewContent({
      contentId: PRODUCT_SLUG,
      contentName: 'Magnetic Gym Bag',
      value: unitPrice,
    });

    trackEvent.mutate({
      data: {
        name: EventInputName.product_view,
        productSlug: PRODUCT_SLUG,
        path: window.location.pathname,
        source: attribution.source,
        campaign: attribution.campaign,
        metadata: { lang },
      },
    });
  }, []);

  useEffect(() => {
    const target = orderSectionRef.current;
    if (!target || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        setIsOrderFormVisible(entries[0]?.isIntersecting ?? false);
      },
      { threshold: 0.15 },
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  const scrollToOrder = (ctaSource: string) => {
    trackClickButton(ctaSource);
    orderSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleFirstFormInteraction = () => {
    trackInitiateCheckout(quantity, total);
    if (!checkoutStartedSentRef.current) {
      checkoutStartedSentRef.current = true;
      trackEvent.mutate({
        data: {
          name: EventInputName.checkout_started,
          productSlug: PRODUCT_SLUG,
          path: window.location.pathname,
          source: attribution.source,
          campaign: attribution.campaign,
          metadata: { quantity },
        },
      });
    }
  };

  const setField = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => {
    setFormError(null);
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (orderMutation.isPending || submittedOrder) return;

    const cleanName = form.customerName.trim();
    const cleanPhone = form.phone.replace(/[\s().-]/g, '');
    const cleanCommune = form.commune.trim();
    const cleanAddress = form.address.trim();

    if (cleanName.length < 2) {
      setFormError(t.validation.name);
      return;
    }
    if (!ALGERIAN_PHONE_REGEX.test(cleanPhone)) {
      setFormError(t.validation.phone);
      return;
    }
    if (!wilayaCode) {
      setFormError(t.validation.wilaya);
      return;
    }
    if (cleanCommune.length < 2) {
      setFormError(t.validation.commune);
      return;
    }
    if (!form.consent) {
      setFormError(t.validation.consent);
      return;
    }

    const resolvedAddress =
      cleanAddress.length >= 4
        ? cleanAddress
        : `${cleanCommune} — ${deliveryType === DeliveryType.bureau ? 'Stop Desk' : 'Domicile'}`;

    trackClickButton('form_submit');
    handleFirstFormInteraction();

    orderMutation.mutate(
      {
        data: {
          productSlug: PRODUCT_SLUG,
          quantity,
          customerName: cleanName,
          phone: cleanPhone,
          wilayaCode,
          commune: cleanCommune,
          address: resolvedAddress,
          deliveryType,
          notes: form.notes.trim() || null,
          source: attribution.source,
          campaign: attribution.campaign,
          consent: true,
        },
      },
      {
        onSuccess: (order) => {
          setSubmittedOrder(order);
          setFormError(null);

          trackPlaceAnOrder({
            orderNumber: order.orderNumber,
            value: order.totalDa,
            quantity: order.quantity,
            contentId: order.productSlug,
            contentName: 'Magnetic Gym Bag',
            unitPrice: order.productPriceDa,
          });

          trackEvent.mutate({
            data: {
              name: EventInputName.order_submitted,
              productSlug: order.productSlug,
              path: window.location.pathname,
              source: attribution.source,
              campaign: attribution.campaign,
              metadata: {
                orderNumber: order.orderNumber,
                totalDa: order.totalDa,
                wilayaCode: order.wilayaCode,
              },
            },
          });
        },
        onError: () => {
          setFormError(t.validation.genericError);
        },
      },
    );
  };

  const resetForNewOrder = () => {
    setSubmittedOrder(null);
    setFormError(null);
    setQuantity(1);
    setForm({
      customerName: '',
      phone: '',
      commune: '',
      address: '',
      notes: '',
      consent: true,
    });
  };

  const benefitIcons = [Magnet, ShieldCheck, Zap, Sparkles];

  return (
    <div className="lp-shell">
      {/* Header: Clean text wordmark ("Liana.") + language toggle + quick order CTA */}
      <header className="lp-header">
        <div className="container lp-nav">
          <a href="#top" className="lp-wordmark" data-testid="link-brand">
            Liana<span className="lp-wordmark-dot">.</span>
          </a>
          <div className="lp-nav-actions">
            <button
              type="button"
              className="lp-lang-btn"
              onClick={() => setLang((prev) => (prev === 'ar' ? 'fr' : 'ar'))}
              data-testid="button-toggle-lang"
              aria-label="Toggle language"
            >
              {t.langSwitch}
            </button>
            <button
              type="button"
              className="button button-primary lp-header-cta"
              onClick={() => scrollToOrder('header_cta')}
              data-testid="button-header-order"
            >
              {t.headerCta}
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* 1. HERO: Product Photos Immediately Above the Fold on Mobile */}
        <section className="lp-hero">
          <div className="container lp-hero-grid">
            {/* Copy + Price + Instant CTA */}
            <div>
              <div className="lp-hero-top-row">
                <span className="lp-badge">
                  <Truck size={13} /> {t.heroBadge}
                </span>
                <span className="lp-price-inline">{formatPrice(unitPrice, lang)}</span>
              </div>

              <h1 className="lp-hero-title display">{t.heroTitle}</h1>
              <p className="lp-hero-sub">{t.heroSub}</p>

              <button
                type="button"
                className="button button-primary lp-cta-btn lp-cta-btn-inline"
                onClick={() => scrollToOrder('hero_cta')}
                data-testid="button-hero-order"
              >
                {t.heroCta}
              </button>

              <div className="lp-trust-strip">
                <div className="lp-trust-chip">
                  <ShieldCheck size={14} />
                  <span>{t.trustItems.cod}</span>
                </div>
                <div className="lp-trust-chip">
                  <MapPin size={14} />
                  <span>{t.trustItems.wilayas}</span>
                </div>
                <div className="lp-trust-chip">
                  <Clock size={14} />
                  <span>{t.trustItems.eta}</span>
                </div>
                <div className="lp-trust-chip">
                  <RefreshCw size={14} />
                  <span>{t.trustItems.returns}</span>
                </div>
              </div>
            </div>

            {/* Instant Real Photo Gallery + Video/GIF Action Slot (appears FIRST on mobile) */}
            <div className="lp-hero-media-col">
              <div className="lp-media-card">
                {selectedImage === 0 && HERO_MEDIA_CONFIG.videoUrl ? (
                  <video
                    src={HERO_MEDIA_CONFIG.videoUrl}
                    poster={HERO_MEDIA_CONFIG.posterUrl}
                    autoPlay
                    loop
                    muted
                    playsInline
                  />
                ) : selectedImage === 0 && HERO_MEDIA_CONFIG.gifUrl ? (
                  <img
                    src={HERO_MEDIA_CONFIG.gifUrl}
                    alt="Magnetic Gym Bag in action"
                    fetchPriority="high"
                  />
                ) : (
                  <img
                    src={productImages[selectedImage] || productImages[0]}
                    alt={lang === 'ar' ? 'حقيبة الجيم المغناطيسية' : 'Sac de sport magnétique'}
                    fetchPriority={selectedImage === 0 ? 'high' : 'auto'}
                  />
                )}

                <span className="lp-media-pill">
                  <Camera size={12} /> {t.realPhotosTag}
                </span>

                {selectedImage === 0 && !HERO_MEDIA_CONFIG.videoUrl && !HERO_MEDIA_CONFIG.gifUrl && (
                  <span className="lp-media-pill lp-media-pill-bottom">
                    <Play size={11} /> {t.videoSlotPill}
                  </span>
                )}
              </div>

              <div className="lp-hero-thumbs" aria-label="Product photos">
                {productImages.map((img, idx) => (
                  <button
                    key={img}
                    type="button"
                    className={`lp-hero-thumb ${selectedImage === idx ? 'active' : ''}`}
                    onClick={() => setSelectedImage(idx)}
                    data-testid={`button-gallery-image-${idx}`}
                  >
                    <img
                      src={img}
                      alt={`Magnetic Gym Bag ${idx + 1}`}
                      loading={idx > 3 ? 'lazy' : 'eager'}
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 2. COMPACT 2x2 BENEFITS */}
        <section className="lp-section lp-section-alt">
          <div className="container">
            <div className="lp-section-head">
              <h2 className="display">{t.benefitsTitle}</h2>
            </div>
            <div className="lp-benefits-grid">
              {t.benefits.map((item, idx) => {
                const Icon = benefitIcons[idx % benefitIcons.length];
                return (
                  <article className="lp-mini-card" key={item.title}>
                    <div className="lp-mini-head">
                      <div className="lp-mini-icon">
                        <Icon size={15} />
                      </div>
                      <h3>{item.title}</h3>
                    </div>
                    <p>{item.desc}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* 3. HOW IT WORKS (compact 3-step strip) */}
        <section className="lp-section">
          <div className="container">
            <div className="lp-section-head">
              <h2 className="display">{t.howTitle}</h2>
            </div>
            <div className="lp-steps-grid">
              {t.howSteps.map((s) => (
                <article className="lp-step-card" key={s.step}>
                  <span className="lp-step-num">{s.step}</span>
                  <div>
                    <h3>{s.title}</h3>
                    <p>{s.desc}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 4. WHAT FITS INSIDE (real flatlay photo + scannable features) */}
        <section className="lp-section lp-section-alt">
          <div className="container">
            <div className="lp-section-head">
              <h2 className="display">{t.featuresTitle}</h2>
            </div>
            <div className="lp-features-split">
              <div className="lp-flatlay-box">
                <img
                  src="/real_photos/1000013716.jpg"
                  alt={t.featuresFlatlayCaption}
                  loading="lazy"
                />
                <span className="lp-flatlay-caption">{t.featuresFlatlayCaption}</span>
              </div>
              <ul className="lp-feature-list">
                {t.featuresList.map((feat) => (
                  <li key={feat}>
                    <Check size={16} />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* 5. COMPACT REVIEWS (PLACEHOLDERS) */}
        <section className="lp-section">
          <div className="container">
            <div className="lp-section-head">
              <h2 className="display">{t.reviewsTitle}</h2>
              <span className="lp-placeholder-tag">{t.reviewsPlaceholderBadge}</span>
            </div>
            <div className="lp-reviews-grid">
              {t.reviews.map((rev) => (
                <article className="lp-review-card" key={rev.name}>
                  <div className="lp-stars" aria-label="5 stars">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} size={13} fill="currentColor" />
                    ))}
                  </div>
                  <p>{rev.text}</p>
                  <div className="lp-review-author">{rev.name}</div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 6. COMPACT FAQ */}
        <section className="lp-section" style={{ paddingTop: 6 }}>
          <div className="container" style={{ maxWidth: 740 }}>
            <div className="lp-section-head">
              <h2 className="display">{t.faqTitle}</h2>
            </div>
            <div className="lp-faq-list">
              {t.faqs.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div className="lp-faq-item" key={item.q}>
                    <button
                      type="button"
                      className="lp-faq-trigger"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        size={16}
                        style={{
                          transform: isOpen ? 'rotate(180deg)' : 'none',
                          transition: 'transform 0.2s ease',
                          flex: 'none',
                        }}
                      />
                    </button>
                    {isOpen && <div className="lp-faq-answer">{item.a}</div>}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 7. FINAL CTA + ON-PAGE COD ORDER FORM */}
        <section className="lp-section lp-section-alt" id="order-form" ref={orderSectionRef}>
          <div className="container lp-order-wrap">
            <div className="lp-section-head" style={{ textAlign: 'center' }}>
              <h2 className="display">{t.finalCtaTitle}</h2>
              <p>{t.finalCtaSub}</p>
            </div>

            {submittedOrder ? (
              <div className="success-card" data-testid="order-success-card">
                <div className="success-icon">
                  <Check size={28} />
                </div>
                <h2>{t.success.title}</h2>
                <p>
                  {t.success.subtitle.replace('{name}', submittedOrder.customerName)}{' '}
                  <strong>#{submittedOrder.orderNumber}</strong>
                </p>
                <p>{t.success.body}</p>
                <div
                  style={{
                    background: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: 14,
                    padding: 12,
                    margin: '14px 0',
                    textAlign: 'start',
                    fontSize: 13,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                    <span>{t.success.wilayaLabel}</span>
                    <strong>
                      {submittedOrder.wilaya} — {submittedOrder.commune}
                    </strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                    <span>{t.success.qtyLabel}</span>
                    <strong>{submittedOrder.quantity}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>{t.success.totalLabel}</span>
                    <strong>{formatPrice(submittedOrder.totalDa, lang)}</strong>
                  </div>
                </div>
                <button
                  type="button"
                  className="button button-dark"
                  onClick={resetForNewOrder}
                  data-testid="button-new-order"
                >
                  {t.success.newOrderBtn}
                </button>
              </div>
            ) : (
              <form
                className="lp-order-card"
                onSubmit={handleSubmit}
                onFocus={handleFirstFormInteraction}
                noValidate
              >
                <div className="lp-order-header">
                  <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>{t.formTitle}</h3>
                  <span className="lp-badge">{formatPrice(unitPrice, lang)}</span>
                </div>

                <div className="form-grid">
                  <div className="field full">
                    <label htmlFor="customerName">{t.fullNameLabel}</label>
                    <input
                      id="customerName"
                      value={form.customerName}
                      onChange={(e) => setField('customerName', e.target.value)}
                      placeholder={t.fullNamePlaceholder}
                      data-testid="input-customer-name"
                      autoComplete="name"
                      required
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="phone">{t.phoneLabel}</label>
                    <input
                      id="phone"
                      type="tel"
                      inputMode="tel"
                      dir="ltr"
                      value={form.phone}
                      onChange={(e) => setField('phone', e.target.value)}
                      placeholder={t.phonePlaceholder}
                      data-testid="input-phone"
                      autoComplete="tel"
                      required
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="wilaya">{t.wilayaLabel}</label>
                    <select
                      id="wilaya"
                      value={wilayaCode}
                      onChange={(e) => {
                        setFormError(null);
                        setWilayaCode(e.target.value);
                      }}
                      data-testid="select-wilaya"
                      required
                    >
                      <option value="">{t.wilayaPlaceholder}</option>
                      {rates.map((rate) => (
                        <option key={rate.wilayaCode} value={rate.wilayaCode}>
                          {rate.wilayaCode} — {lang === 'ar' ? `${rate.wilayaArabic} (${rate.wilaya})` : rate.wilaya}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="field">
                    <label htmlFor="commune">{t.communeLabel}</label>
                    <input
                      id="commune"
                      value={form.commune}
                      onChange={(e) => setField('commune', e.target.value)}
                      placeholder={t.communePlaceholder}
                      data-testid="input-commune"
                      required
                    />
                  </div>

                  <div className="field">
                    <label>{t.quantityLabel}</label>
                    <div className="lp-qty-stepper">
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        aria-label="Decrease quantity"
                        data-testid="button-qty-minus"
                      >
                        −
                      </button>
                      <span data-testid="text-quantity">{quantity}</span>
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.min(10, q + 1))}
                        aria-label="Increase quantity"
                        data-testid="button-qty-plus"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div className="field full">
                    <label>{t.deliveryTypeLabel}</label>
                    <div className="delivery-choice">
                      <button
                        type="button"
                        className={`delivery-option lp-delivery-option ${deliveryType === DeliveryType.home ? 'selected' : ''}`}
                        onClick={() => setDeliveryType(DeliveryType.home)}
                        data-testid="button-delivery-home"
                      >
                        <strong>{t.deliveryHome}</strong>
                        <span>
                          {selectedRate ? formatPrice(selectedRate.homeDeliveryDa, lang) : t.selectWilayaFirst}
                        </span>
                      </button>
                      <button
                        type="button"
                        className={`delivery-option lp-delivery-option ${deliveryType === DeliveryType.bureau ? 'selected' : ''}`}
                        onClick={() => setDeliveryType(DeliveryType.bureau)}
                        data-testid="button-delivery-bureau"
                      >
                        <strong>{t.deliveryBureau}</strong>
                        <span>
                          {selectedRate ? formatPrice(selectedRate.bureauDeliveryDa, lang) : t.selectWilayaFirst}
                        </span>
                      </button>
                    </div>
                  </div>

                  <div className="field full">
                    <label htmlFor="address">{t.addressLabel}</label>
                    <input
                      id="address"
                      value={form.address}
                      onChange={(e) => setField('address', e.target.value)}
                      placeholder={t.addressPlaceholder}
                      data-testid="input-address"
                    />
                  </div>

                  <div className="field full">
                    <label htmlFor="notes">{t.notesLabel}</label>
                    <input
                      id="notes"
                      value={form.notes}
                      onChange={(e) => setField('notes', e.target.value)}
                      placeholder={t.notesPlaceholder}
                      data-testid="input-order-notes"
                    />
                  </div>
                </div>

                {/* Live Total Breakdown */}
                <div className="summary-line">
                  <span>
                    {t.summaryProduct} × {quantity}
                  </span>
                  <strong>{formatPrice(subtotal, lang)}</strong>
                </div>
                <div className="summary-line">
                  <span>{t.summaryDelivery}</span>
                  <strong>{selectedRate ? formatPrice(deliveryFee, lang) : '—'}</strong>
                </div>
                <div className="summary-line total">
                  <span>{t.summaryTotal}</span>
                  <strong data-testid="text-order-total">{formatPrice(total, lang)}</strong>
                </div>

                <label className="consent">
                  <input
                    type="checkbox"
                    checked={form.consent}
                    onChange={(e) => setField('consent', e.target.checked)}
                    data-testid="input-consent"
                  />
                  <span>{t.consentText}</span>
                </label>

                {formError && (
                  <p className="lp-field-error" role="alert" style={{ marginBottom: 10 }}>
                    {formError}
                  </p>
                )}

                <button
                  type="submit"
                  className="button button-primary lp-cta-btn"
                  disabled={orderMutation.isPending || product?.available === false}
                  data-testid="button-submit-order"
                >
                  {orderMutation.isPending ? t.submittingBtn : t.submitBtn}
                </button>

                <div className="lp-trust-strip" style={{ marginTop: 12 }}>
                  <div className="lp-trust-chip">
                    <ShieldCheck size={14} />
                    <span>{t.trustItems.cod}</span>
                  </div>
                  <div className="lp-trust-chip">
                    <PackageCheck size={14} />
                    <span>{t.trustItems.wilayas}</span>
                  </div>
                  <div className="lp-trust-chip">
                    <Clock size={14} />
                    <span>{selectedRate ? selectedRate.eta : t.trustItems.eta}</span>
                  </div>
                  <div className="lp-trust-chip">
                    <RefreshCw size={14} />
                    <span>{t.trustItems.returns}</span>
                  </div>
                </div>
              </form>
            )}
          </div>
        </section>
      </main>

      {/* Footer: clean text wordmark ("Liana.") */}
      <footer className="lp-footer">
        <div className="container lp-footer-inner">
          <div>
            <span className="lp-wordmark" style={{ fontSize: 18 }}>
              Liana<span className="lp-wordmark-dot">.</span>
            </span>
            <p style={{ margin: '4px 0 0' }}>{t.footerCopy}</p>
          </div>
          <span>{t.footerPolicies}</span>
        </div>
      </footer>

      {/* Mobile Sticky Order Bar */}
      {!isOrderFormVisible && !submittedOrder && (
        <div className="lp-sticky-bar">
          <div className="lp-sticky-price">
            <strong>{formatPrice(unitPrice, lang)}</strong>
            <span>{t.stickySub}</span>
          </div>
          <button
            type="button"
            className="button button-primary lp-sticky-btn"
            onClick={() => scrollToOrder('sticky_mobile_cta')}
            data-testid="button-sticky-order"
          >
            {t.stickyBtn}
          </button>
        </div>
      )}
    </div>
  );
}
