import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { ArrowUpRight, Check, ChevronDown, ChevronRight, CircleAlert, Dumbbell, MapPin, PackageCheck, Phone, RefreshCw, ShieldCheck, ShoppingBag, Truck } from 'lucide-react';
import { Link, Route, Switch, useLocation, useParams, Router as WouterRouter } from 'wouter';
import {
  DeliveryType,
  EventInputName,
  OrderStatus,
  type DeliveryRate,
  type Order,
  type Product,
  getGetAdminSummaryQueryKey,
  getGetProductQueryKey,
  getGetStorefrontQueryKey,
  getListAdminOrdersQueryKey,
  getListDeliveryRatesQueryKey,
  useCreateEvent,
  useCreateOrder,
  useGetAdminSummary,
  useGetProduct,
  useGetStorefront,
  useListAdminOrders,
  useListDeliveryRates,
  useUpdateAdminOrder,
  setBaseUrl,
  setAuthTokenGetter,
} from '@workspace/api-client-react';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';

const queryClient = new QueryClient();
const money = (value: number) => `${new Intl.NumberFormat('fr-DZ').format(value)} DA`;
const productSlug = 'magnetic-gym-bag';
const ADMIN_TOKEN_KEY = 'liana_admin_token';

setAuthTokenGetter(() => window.localStorage.getItem(ADMIN_TOKEN_KEY));
const configuredApiOrigin = import.meta.env.VITE_API_ORIGIN?.trim();
const apiOrigin = configuredApiOrigin && !/your-api-service|example-api/i.test(configuredApiOrigin)
  ? configuredApiOrigin
  : import.meta.env.DEV
    ? null
    : 'https://liana-api.onrender.com';
setBaseUrl(apiOrigin);
const BAG_IMAGES = [
  '/product-assets/magnetic-bag-gym.webp',
  '/product-assets/magnetic-bag-detail.jpg',
  '/product-assets/magnetic-bag-wear.jpg',
  '/product-assets/magnetic-bag-infographic.jpg',
  '/product-assets/magnetic-bag-bottle.jpg',
  '/product-assets/magnetic-bag-rack.jpg',
  '/product-assets/magnetic-bag-night.jpg',
];

function Brand({ dark = false }: { dark?: boolean }) {
  return <Link href="/" className="brand" data-testid="link-brand">
    <img className={`brand-logo ${dark ? 'dark-logo' : ''}`} src={dark ? '/product-assets/liana-logo-embroidered.jpg' : '/product-assets/liana-logo.jpg'} alt="Liana" />
    <span className="brand-wordmark">liana<span style={{ color: 'hsl(var(--primary))' }}>.</span></span>
  </Link>;
}

function ShopNav({ dark = false }: { dark?: boolean }) {
  return <header className={dark ? 'admin-nav' : ''}><div className="container nav"><Brand dark={dark} /><nav className="nav-links">
    <Link href="/product/magnetic-gym-bag" data-testid="link-nav-product">Le sac signature</Link>
    <Link href="/#categories" data-testid="link-nav-categories">Les essentiels</Link>
    {dark ? <Link href="/" data-testid="link-nav-store">Retour boutique</Link> : <Link href="/admin" data-testid="link-nav-admin">Admin</Link>}
  </nav></div></header>;
}

function ProductArt({ product, className = '', src }: { product?: Product; className?: string; src?: string }) {
  const image = src || BAG_IMAGES[0] || product?.imageUrls?.[0];
  return <div className={className}>{image ? <img src={image} alt={product?.nameArabic || 'Liana magnetic gym bag'} /> : <div className="bag-shape" />}</div>;
}

function Home() {
  const { data: storefront, isLoading, isError, refetch } = useGetStorefront({ query: { queryKey: getGetStorefrontQueryKey() } });
  const product = storefront?.featuredProduct;
  const track = useCreateEvent();
  useEffect(() => { track.mutate({ data: { name: EventInputName.page_view, productSlug: null, path: '/', source: null, campaign: null, metadata: null } }); }, []);

  if (isLoading) return <div className="page-shell"><ShopNav /><main className="container hero"><div className="skeleton" style={{ height: 470 }} /></main></div>;
  if (isError || !product) return <div className="page-shell"><ShopNav /><main className="container error-state" style={{ marginTop: 90 }}><CircleAlert size={30} /><h2>Boutique momentanément indisponible</h2><p>Réessayez dans quelques instants.</p><button className="button button-primary" onClick={() => refetch()} data-testid="button-retry-storefront"><RefreshCw size={15} /> Réessayer</button></main></div>;

  return <div className="page-shell fade-in">
    <ShopNav />
    <main>
      <section className="hero"><div className="container hero-grid">
        <div className="hero-copy">
          <div className="eyebrow">Liana · accessoires de sport</div>
          <h1 className="display">Bougez librement.<br /><em>Vivez pleinement.</em></h1>
          <p>Des accessoires sportifs pensés pour accompagner chaque mouvement, du quotidien à l'entraînement.</p>
          <div className="hero-actions"><a href="#categories" className="button button-primary" data-testid="button-hero-discover">Découvrir Liana <ArrowUpRight size={17} /></a><Link href={`/product/${product.slug}`} className="button button-ghost" data-testid="button-hero-shop">Voir le premier produit <ChevronRight size={17} /></Link></div>
          <div className="hero-note"><ShieldCheck size={15} /> Paiement à la livraison · Livraison partout en Algérie</div>
        </div>
        <div className="visual-wrap"><div className="visual-card"><ProductArt product={product} src={BAG_IMAGES[0]} /><div className="visual-sticker">FIRST DROP<br />{money(product.priceDa)}</div></div></div>
      </div></section>
      <div className="trust-strip"><div className="container trust-grid">
        <div className="trust-item"><Truck size={19} /><span>Livraison à domicile ou bureau</span></div>
        <div className="trust-item"><ShieldCheck size={19} /><span>Paiement à la livraison, sans risque</span></div>
        <div className="trust-item"><PackageCheck size={19} /><span>Produit vérifié avant expédition</span></div>
      </div></div>
      <section className="section" id="categories"><div className="container">
        <div className="section-head"><div><div className="eyebrow">La boutique, en mouvement</div><h2 className="display">Un accessoire<br />pour chaque rythme.</h2></div><p>Liana réunit des essentiels qui rendent vos journées plus simples. Nous commençons par le sport, d'autres collections arrivent bientôt.</p></div>
        <div className="category-grid">
          <Link href={`/product/${product.slug}`} className="category-card" data-testid="card-category-training"><div><div className="category-number">01 / MAINTENANT</div><h3>Essentiels<br />d'entraînement</h3><p>Le sac magnétique · disponible</p></div><span className="category-arrow"><ArrowUpRight size={17} /></span></Link>
          <div className="category-card" data-testid="card-category-recovery"><div><div className="category-number">02 / BIENTÔT</div><h3>Récupération<br />et bien-être</h3><p>Disponible prochainement</p></div><span className="category-arrow"><ArrowUpRight size={17} /></span></div>
          <div className="category-card" data-testid="card-category-travel"><div><div className="category-number">03 / BIENTÔT</div><h3>Mobilité<br />et voyage</h3><p>Disponible prochainement</p></div><span className="category-arrow"><ArrowUpRight size={17} /></span></div>
        </div>
      </div></section>
      <section className="section" style={{ paddingTop: 4 }}><div className="container">
        <div className="section-head"><div><div className="eyebrow">Collection 01 · Magnétique</div><h2 className="display">Le premier<br />essentiel.</h2></div><p>Un sac pensé pour la salle, les trajets et les journées bien remplies.</p></div>
        <div className="product-teaser"><div className="teaser-art"><ProductArt product={product} src={BAG_IMAGES[2]} /></div><div className="teaser-copy"><div className="eyebrow">La première pièce Liana</div><h3 className="display">Sac de sport magnétique</h3><p>{product.descriptionArabic || product.description}</p><div className="price-row"><span className="price">{money(product.priceDa)}</span>{product.compareAtPriceDa && <span className="old-price">{money(product.compareAtPriceDa)}</span>}</div><Link href={`/product/${product.slug}`} className="button button-primary" data-testid="button-teaser-order">Découvrir le sac <ShoppingBag size={16} /></Link></div></div>
      </div></section>
      <section className="section" style={{ paddingTop: 20 }}><div className="container"><div className="feature-grid">
        <Feature icon={<Dumbbell size={23} />} title="Pour votre quotidien" text="Salle, bureau ou café : un format pratique qui vous accompagne partout." />
        <Feature icon={<ShieldCheck size={23} />} title="Une ouverture magnétique" text="Un accès rapide et simple pour garder vos essentiels à portée de main." />
        <Feature icon={<MapPin size={23} />} title="Pensé en Algérie" text="Une idée locale, une livraison locale et un service proche de vous." />
      </div></div></section>
      <section className="coming-section"><div className="container"><div className="coming-row">
        <div className="coming-item"><div className="coming-label">SUIVANT / 02</div><h3>Récupération</h3><p>Des pièces pour avant et après l'entraînement.</p></div>
        <div className="coming-item"><div className="coming-label">SUIVANT / 03</div><h3>Mobilité quotidienne</h3><p>Des accessoires pour toute la journée.</p></div>
        <div className="coming-item"><div className="coming-label">SUIVANT / 04</div><h3>Plein air</h3><p>Prêts à vous suivre quand le parcours change.</p></div>
      </div></div></section>
      <section className="quote-block"><div className="container"><blockquote>« Plus qu'un sac de sport : l'essentiel pour votre prochain mouvement. »</blockquote><cite>— Liana, pensée pour bouger avec vous.</cite></div></section>
    </main>
    <footer className="footer"><div className="container footer-inner"><span>© 2025 Liana. Alger, Algérie.</span><span>Instagram · Facebook · COD disponible</span></div></footer>
  </div>;
}

function Feature({ icon, title, text }: { icon: ReactNode; title: string; text: string }) {
  return <article className="feature-card">{icon}<h3>{title}</h3><p>{text}</p></article>;
}

function ProductPage() {
  const { id } = useParams<{ id: string }>();
  const slug = id || productSlug;
  const { data: product, isLoading, isError, refetch } = useGetProduct(slug, { query: { queryKey: getGetProductQueryKey(slug) } });
  const { data: rates = [] } = useListDeliveryRates({ query: { queryKey: getListDeliveryRatesQueryKey() } });
  const orderMutation = useCreateOrder();
  const track = useCreateEvent();
  const [selectedImage, setSelectedImage] = useState(0);
  const [deliveryType, setDeliveryType] = useState<DeliveryType>(DeliveryType.home);
  const [wilayaCode, setWilayaCode] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [submittedOrder, setSubmittedOrder] = useState<Order | null>(null);
  const [form, setForm] = useState({ customerName: '', phone: '', commune: '', address: '', notes: '', consent: false });

  useEffect(() => { track.mutate({ data: { name: EventInputName.product_view, productSlug: slug, path: `/product/${slug}`, source: 'direct', campaign: null, metadata: null } }); }, [slug]);
  const selectedRate = useMemo(() => rates.find((rate) => rate.wilayaCode === wilayaCode), [rates, wilayaCode]);
  const deliveryFee = selectedRate ? (deliveryType === DeliveryType.home ? selectedRate.homeDeliveryDa : selectedRate.bureauDeliveryDa) : 0;
  const total = (product?.priceDa || 3900) * quantity + deliveryFee;
  const setField = (key: keyof typeof form, value: string | boolean) => setForm((current) => ({ ...current, [key]: value }));

  if (isLoading) return <div className="page-shell"><div className="landing-header"><ShopNav dark /></div><main className="container product-layout"><div className="skeleton" style={{ height: 550 }} /><div className="skeleton" style={{ height: 550 }} /></main></div>;
  if (isError || !product) return <div className="page-shell"><div className="landing-header"><ShopNav dark /></div><main className="container error-state" style={{ marginTop: 80 }}><CircleAlert size={30} /><h2>Produit indisponible</h2><button className="button button-primary" onClick={() => refetch()} data-testid="button-retry-product">Réessayer</button></main></div>;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!wilayaCode || !form.consent || form.customerName.trim().length < 2 || form.phone.trim().length < 9 || form.commune.trim().length < 2 || form.address.trim().length < 4) return;
    track.mutate({ data: { name: EventInputName.checkout_started, productSlug: product.slug, path: `/product/${product.slug}`, source: 'direct', campaign: null, metadata: { quantity } } });
    orderMutation.mutate({ data: { productSlug: product.slug, quantity, customerName: form.customerName, phone: form.phone, wilayaCode, commune: form.commune, address: form.address, deliveryType, notes: form.notes || null, source: 'storefront', campaign: null, consent: true } }, {
      onSuccess: (order) => { setSubmittedOrder(order); track.mutate({ data: { name: EventInputName.order_submitted, productSlug: product.slug, path: `/product/${product.slug}`, source: 'storefront', campaign: null, metadata: { orderNumber: order.orderNumber } } }); },
    });
  };

  return <div className="page-shell landing-main fade-in"><div className="landing-header"><ShopNav dark /></div><main className="container product-layout">
    <div className="gallery"><div className="gallery-main"><ProductArt product={product} src={BAG_IMAGES[selectedImage]} /></div><div className="gallery-thumbs">{BAG_IMAGES.map((image, index) => <button key={image} className={`gallery-thumb ${selectedImage === index ? 'active' : ''}`} onClick={() => setSelectedImage(index)} data-testid={`button-gallery-image-${index}`}><img src={image} alt={`Liana magnetic gym bag view ${index + 1}`} /></button>)}</div></div>
    <div className="product-info"><div className="eyebrow">Sac de sport · {product.available ? 'En stock' : 'Rupture de stock'}</div><h1 className="display">Sac de sport magnétique</h1><p className="arabic-name">{product.nameArabic}</p><p className="product-description">{product.descriptionArabic || product.description}</p><ul className="product-highlights">{product.highlights.map((highlight) => <li key={highlight}>{highlight}</li>)}</ul><div className="price-large">{money(product.priceDa)} {product.compareAtPriceDa && <span className="old-price" style={{ fontSize: 16, fontFamily: 'var(--app-font-sans)', marginLeft: 7 }}>{money(product.compareAtPriceDa)}</span>}</div><div className="product-meta"><span className="meta-pill">Couleur · Noir</span><span className="meta-pill">Paiement à la livraison</span><span className="meta-pill">Stock · {product.stock} pièces</span></div>
      {submittedOrder ? <div className="success-card"><div className="success-icon"><Check size={28} /></div><h2>Commande confirmée.</h2><p>Merci {submittedOrder.customerName}. Votre commande <strong>#{submittedOrder.orderNumber}</strong> est bien reçue. On vous appelle bientôt pour confirmer.</p><Link href="/" className="button button-dark" data-testid="link-success-home">Retour à l'accueil</Link></div> : <form className="checkout-card" onSubmit={handleSubmit}><h2>اطلبها الآن</h2><p className="subheading">Remplissez vos infos — on s'occupe du reste.</p><div className="form-grid">
        <div className="field full"><label htmlFor="customerName">الاسم الكامل · Nom complet</label><input id="customerName" value={form.customerName} onChange={(e) => setField('customerName', e.target.value)} placeholder="Ex. Sara Benali" data-testid="input-customer-name" required /></div>
        <div className="field"><label htmlFor="phone">Téléphone</label><input id="phone" type="tel" value={form.phone} onChange={(e) => setField('phone', e.target.value)} placeholder="05 5X XX XX XX" data-testid="input-phone" required /></div>
        <div className="field"><label htmlFor="wilaya">Wilaya</label><select id="wilaya" value={wilayaCode} onChange={(e) => setWilayaCode(e.target.value)} data-testid="select-wilaya" required><option value="">Choisir</option>{rates.map((rate: DeliveryRate) => <option key={rate.wilayaCode} value={rate.wilayaCode}>{rate.wilayaArabic} · {rate.wilaya}</option>)}</select></div>
        <div className="field"><label htmlFor="commune">Commune</label><input id="commune" value={form.commune} onChange={(e) => setField('commune', e.target.value)} placeholder="Votre commune" data-testid="input-commune" required /></div>
        <div className="field"><label htmlFor="quantity">Quantité</label><select id="quantity" value={quantity} onChange={(e) => setQuantity(Number(e.target.value))} data-testid="select-quantity">{[1, 2, 3].map((n) => <option key={n} value={n}>{n} {n === 1 ? 'pièce' : 'pièces'}</option>)}</select></div>
        <div className="field full"><label htmlFor="address">Adresse · Adresse de livraison</label><input id="address" value={form.address} onChange={(e) => setField('address', e.target.value)} placeholder="Cité, rue, numéro..." data-testid="input-address" required /></div>
        <div className="field full"><label>Mode de livraison</label><div className="delivery-choice"><button type="button" className={`delivery-option ${deliveryType === DeliveryType.home ? 'selected' : ''}`} onClick={() => setDeliveryType(DeliveryType.home)} data-testid="button-delivery-home"><strong>À domicile</strong><span>{selectedRate ? money(selectedRate.homeDeliveryDa) : 'Choisir wilaya'}</span></button><button type="button" className={`delivery-option ${deliveryType === DeliveryType.bureau ? 'selected' : ''}`} onClick={() => setDeliveryType(DeliveryType.bureau)} data-testid="button-delivery-bureau"><strong>Bureau de livraison</strong><span>{selectedRate ? money(selectedRate.bureauDeliveryDa) : 'Choisir wilaya'}</span></button></div></div>
        <div className="field full"><label htmlFor="notes">Note (optionnel)</label><textarea id="notes" value={form.notes} onChange={(e) => setField('notes', e.target.value)} placeholder="Un détail pour la livraison ?" data-testid="input-order-notes" /></div>
      </div><div className="summary-line"><span>Produit × {quantity}</span><strong>{money(product.priceDa * quantity)}</strong></div><div className="summary-line"><span>Livraison</span><strong>{deliveryFee ? money(deliveryFee) : '—'}</strong></div><div className="summary-line total"><span>Total à payer</span><strong>{money(total)}</strong></div><label className="consent"><input type="checkbox" checked={form.consent} onChange={(e) => setField('consent', e.target.checked)} data-testid="input-consent" /> <span>J'accepte d'être contacté(e) pour confirmer ma commande. الدفع عند الاستلام.</span></label><button className="button button-primary button-wide" type="submit" disabled={orderMutation.isPending || !product.available} data-testid="button-submit-order">{orderMutation.isPending ? 'Envoi en cours...' : 'اطلب الآن · Commander'} <ChevronRight size={16} /></button>{orderMutation.isError && <p style={{ color: 'hsl(var(--destructive))', fontSize: 12, marginBottom: 0 }}>Une erreur est survenue. Vérifiez vos informations et réessayez.</p>}</form>}
      <div className="info-band"><div><Truck size={17} /><span>Livraison 58 wilayas<br /><strong>2–5 jours ouvrés</strong></span></div><div><Phone size={17} /><span>Confirmation par téléphone<br /><strong>Pas de paiement en ligne</strong></span></div><div><ShieldCheck size={17} /><span>Commande sûre<br /><strong>Payez à la réception</strong></span></div></div>
    </div>
  </main></div>;
}

function Admin() {
  const [token, setToken] = useState(() => window.localStorage.getItem(ADMIN_TOKEN_KEY) || '');
  const [draftToken, setDraftToken] = useState(token);
  const [filter, setFilter] = useState<'all' | OrderStatus>('all');
  const queryClient = useQueryClient();
  const params = filter === 'all' ? { limit: 100 } : { limit: 100, status: filter };
  const { data: summary, isLoading: summaryLoading, isError: summaryError, refetch: refetchSummary } = useGetAdminSummary({ query: { queryKey: getGetAdminSummaryQueryKey() } });
  const { data: orders = [], isLoading: ordersLoading, isError: ordersError, refetch: refetchOrders } = useListAdminOrders(params, { query: { queryKey: getListAdminOrdersQueryKey(params) } });
  const updateOrder = useUpdateAdminOrder();
  if (!token) return <AdminLogin onAuthenticated={(nextToken) => { window.localStorage.setItem(ADMIN_TOKEN_KEY, nextToken); setToken(nextToken); }} value={draftToken} onChange={setDraftToken} />;
  const updateStatus = (order: Order, status: OrderStatus) => updateOrder.mutate({ id: order.id, data: { status } }, { onSuccess: () => { queryClient.invalidateQueries({ queryKey: getListAdminOrdersQueryKey() }); queryClient.invalidateQueries({ queryKey: getGetAdminSummaryQueryKey() }); } });
  return <div className="admin-shell"><ShopNav dark /><main className="container"><div className="admin-top"><div><div className="eyebrow">Liana operations</div><h1 className="display">Bonjour, team.</h1><p>Suivez chaque commande, sans perdre le fil.</p></div><div className="admin-actions"><button className="button admin-refresh" onClick={() => { refetchSummary(); refetchOrders(); }} data-testid="button-refresh-admin"><RefreshCw size={15} /> Actualiser</button><button className="button admin-refresh" onClick={() => { window.localStorage.removeItem(ADMIN_TOKEN_KEY); setToken(''); }} data-testid="button-logout-admin">Déconnexion</button></div></div>
    {summaryError ? <div className="error-state"><CircleAlert size={23} /><p>Les statistiques n'ont pas pu charger.</p><button className="button admin-refresh" onClick={() => refetchSummary()} data-testid="button-retry-summary">Réessayer</button></div> : <div className="metric-grid">
      <Metric label="Commandes totales" value={summaryLoading ? '—' : summary?.totalOrders ?? 0} detail={`${summary?.eventCount ?? 0} visites enregistrées`} /><Metric label="À traiter" value={summaryLoading ? '—' : summary?.newOrders ?? 0} detail="Nouvelles commandes" /><Metric label="Livrées" value={summaryLoading ? '—' : summary?.deliveredOrders ?? 0} detail={`${summary?.conversionRate ?? 0}% conversion`} /><Metric label="Chiffre d'affaires" value={summaryLoading ? '—' : money(summary?.revenueDa ?? 0)} detail={`${summary?.confirmedOrders ?? 0} confirmées`} />
    </div>}
    <section className="orders-panel"><div className="orders-head"><h2>Commandes récentes</h2><select className="filter" value={filter} onChange={(e) => setFilter(e.target.value as 'all' | OrderStatus)} data-testid="select-order-filter"><option value="all">Toutes les commandes</option><option value={OrderStatus.new}>Nouvelles</option><option value={OrderStatus.confirmed}>Confirmées</option><option value={OrderStatus.shipped}>Expédiées</option><option value={OrderStatus.delivered}>Livrées</option><option value={OrderStatus.refused}>Refusées</option><option value={OrderStatus.cancelled}>Annulées</option></select></div>
      {ordersError ? <div className="empty-orders"><CircleAlert size={24} /><p>Impossible de charger les commandes.</p><button className="button admin-refresh" onClick={() => refetchOrders()} data-testid="button-retry-orders">Réessayer</button></div> : ordersLoading ? <div style={{ padding: 22 }}><div className="skeleton" style={{ height: 220 }} /></div> : orders.length === 0 ? <div className="empty-orders"><ShoppingBag size={28} /><p>Aucune commande dans ce filtre.</p></div> : <div className="table-scroll"><table className="orders-table"><thead><tr><th>Client</th><th>Commande</th><th>Livraison</th><th>Total</th><th>Statut</th><th>Action</th></tr></thead><tbody>{orders.map((order) => <tr key={order.id}><td><div className="order-name">{order.customerName}</div><div className="order-sub">{order.phone}</div></td><td><div className="order-name">#{order.orderNumber}</div><div className="order-sub">{order.quantity} × {order.productName}</div></td><td><div className="order-name">{order.wilaya}</div><div className="order-sub">{order.commune} · {order.deliveryType === DeliveryType.home ? 'Domicile' : 'Bureau'}</div></td><td className="order-name">{money(order.totalDa)}</td><td><span className={`status status-${order.status}`}>{order.status}</span></td><td><StatusMenu status={order.status} disabled={updateOrder.isPending} onChange={(status) => updateStatus(order, status)} testId={`select-status-${order.id}`} /></td></tr>)}</tbody></table></div>}
    </section></main></div>;
}

function Metric({ label, value, detail }: { label: string; value: string | number; detail: string }) {
  return <div className="metric"><div className="label">{label}</div><div className="value">{value}</div><div className="detail">{detail}</div></div>;
}

const orderStatuses = [OrderStatus.new, OrderStatus.confirmed, OrderStatus.shipped, OrderStatus.delivered, OrderStatus.refused, OrderStatus.cancelled];

function StatusMenu({ status, disabled, onChange, testId }: { status: OrderStatus; disabled: boolean; onChange: (status: OrderStatus) => void; testId: string }) {
  const [open, setOpen] = useState(false);
  return <div className="status-menu"><button type="button" className="status-menu-trigger" onClick={() => setOpen((current) => !current)} disabled={disabled} aria-expanded={open} data-testid={testId}><span>{status}</span><ChevronDown size={13} /></button>{open && <div className="status-menu-list" role="menu">{orderStatuses.map((option) => <button type="button" role="menuitem" className={option === status ? 'active' : ''} key={option} onClick={() => { onChange(option); setOpen(false); }}>{option}</button>)}</div>}</div>;
}

function Router() {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}><Switch><Route path="/" component={Home} /><Route path="/product/:id" component={ProductPage} /><Route path="/admin" component={Admin} /><Route component={NotFound} /></Switch></ErrorBoundary>;
}

export default function App() {
  return <QueryClientProvider client={queryClient}><TooltipProvider><WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}><Router /></WouterRouter><Toaster /></TooltipProvider></QueryClientProvider>;
}

function AdminLogin({ value, onChange, onAuthenticated }: { value: string; onChange: (value: string) => void; onAuthenticated: (token: string) => void }) {
  return <div className="admin-shell"><ShopNav dark /><main className="container admin-login"><div className="checkout-card admin-login-card"><div className="eyebrow">Liana operations</div><h1 className="display">Accès privé.</h1><p>Entrez le token administrateur configuré pour cette boutique.</p><form onSubmit={(event) => { event.preventDefault(); if (value.trim()) onAuthenticated(value.trim()); }}><input type="password" value={value} onChange={(event) => onChange(event.target.value)} placeholder="Token admin" autoComplete="current-password" required /><button className="button button-primary button-wide" type="submit">Ouvrir le dashboard</button></form></div></main></div>;
}