import { useEffect, useState } from 'react';
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { CircleAlert, RefreshCw, ShoppingBag } from 'lucide-react';
import { Link, Route, Switch, useLocation, Router as WouterRouter } from 'wouter';
import {
  DeliveryType,
  OrderStatus,
  type Order,
  getGetAdminSummaryQueryKey,
  getListAdminOrdersQueryKey,
  useGetAdminSummary,
  useListAdminOrders,
  useUpdateAdminOrder,
  setBaseUrl,
  setAuthTokenGetter,
} from '@workspace/api-client-react';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { LandingPage } from '@/pages/LandingPage';
import { LegacyStorefront } from '@/pages/LegacyStorefront';
import NotFound from '@/pages/not-found';

const queryClient = new QueryClient();
const money = (value: number) => `${new Intl.NumberFormat('fr-DZ').format(value)} DA`;
const ADMIN_TOKEN_KEY = 'liana_admin_token';

setAuthTokenGetter(() => window.localStorage.getItem(ADMIN_TOKEN_KEY));
const configuredApiOrigin = import.meta.env.VITE_API_ORIGIN?.trim();
const isLocalOrigin = (url: string) => /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(url);
const apiOrigin =
  configuredApiOrigin && !/your-api-service|example-api/i.test(configuredApiOrigin)
    ? import.meta.env.DEV && isLocalOrigin(configuredApiOrigin)
      ? null
      : configuredApiOrigin
    : import.meta.env.DEV
      ? null
      : 'https://liana-api.onrender.com';
setBaseUrl(apiOrigin);

function getApiErrorStatus(error: unknown): number | undefined {
  if (typeof error === 'object' && error !== null && 'status' in error && typeof error.status === 'number') {
    return error.status;
  }
  return undefined;
}

function shouldRetryAdminQuery(failureCount: number, error: unknown): boolean {
  const status = getApiErrorStatus(error);
  if (status === 401 || status === 403 || status === 503) return false;
  return failureCount < 2;
}

function Brand() {
  return (
    <Link href="/" className="brand" data-testid="link-brand">
      <span className="brand-wordmark">
        Liana<span style={{ color: 'hsl(var(--primary))' }}>.</span>
      </span>
    </Link>
  );
}

function AdminNav() {
  return (
    <header className="admin-nav">
      <div className="container nav">
        <Brand />
        <nav className="nav-links">
          <Link href="/" data-testid="link-nav-store">
            Voir la page produit
          </Link>
        </nav>
      </div>
    </header>
  );
}

function Admin() {
  const [token, setToken] = useState(() => window.localStorage.getItem(ADMIN_TOKEN_KEY) || '');
  const [draftToken, setDraftToken] = useState(token);
  const [filter, setFilter] = useState<'all' | OrderStatus>('all');
  const queryClient = useQueryClient();
  const params = filter === 'all' ? { limit: 100 } : { limit: 100, status: filter };
  const isAuthenticated = Boolean(token);
  const {
    data: summary,
    isLoading: summaryLoading,
    isError: summaryError,
    error: summaryErrorObj,
    refetch: refetchSummary,
  } = useGetAdminSummary({
    query: {
      queryKey: getGetAdminSummaryQueryKey(),
      enabled: isAuthenticated,
      retry: shouldRetryAdminQuery,
    },
  });
  const {
    data: orders = [],
    isLoading: ordersLoading,
    isError: ordersError,
    error: ordersErrorObj,
    refetch: refetchOrders,
  } = useListAdminOrders(params, {
    query: {
      queryKey: getListAdminOrdersQueryKey(params),
      enabled: isAuthenticated,
      retry: shouldRetryAdminQuery,
    },
  });
  const updateOrder = useUpdateAdminOrder();

  useEffect(() => {
    document.documentElement.lang = 'fr';
    document.documentElement.dir = 'ltr';
  }, []);

  const logout = () => {
    window.localStorage.removeItem(ADMIN_TOKEN_KEY);
    setToken('');
    queryClient.removeQueries({ queryKey: getGetAdminSummaryQueryKey() });
    queryClient.removeQueries({ queryKey: getListAdminOrdersQueryKey() });
  };

  if (!token) {
    return (
      <AdminLogin
        onAuthenticated={(nextToken) => {
          window.localStorage.setItem(ADMIN_TOKEN_KEY, nextToken);
          setToken(nextToken);
          queryClient.invalidateQueries({ queryKey: getGetAdminSummaryQueryKey() });
          queryClient.invalidateQueries({ queryKey: getListAdminOrdersQueryKey() });
        }}
        value={draftToken}
        onChange={setDraftToken}
      />
    );
  }

  const isAuthError =
    getApiErrorStatus(summaryErrorObj) === 401 || getApiErrorStatus(ordersErrorObj) === 401;

  const updateStatus = (order: Order, status: OrderStatus) =>
    updateOrder.mutate(
      { id: order.id, data: { status } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListAdminOrdersQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetAdminSummaryQueryKey() });
        },
      },
    );

  return (
    <div className="admin-shell">
      <AdminNav />
      <main className="container">
        <div className="admin-top">
          <div>
            <div className="eyebrow">Liana operations</div>
            <h1 className="display">Bonjour, team.</h1>
            <p>Suivez chaque commande, sans perdre le fil.</p>
          </div>
          <div className="admin-actions">
            <button
              className="button admin-refresh"
              onClick={() => {
                refetchSummary();
                refetchOrders();
              }}
              data-testid="button-refresh-admin"
            >
              <RefreshCw size={15} /> Actualiser
            </button>
            <button
              className="button admin-refresh"
              onClick={logout}
              data-testid="button-logout-admin"
            >
              Déconnexion
            </button>
          </div>
        </div>
        {isAuthError ? (
          <div className="error-state">
            <CircleAlert size={23} />
            <p>Token administrateur invalide ou expiré. Veuillez vous reconnecter.</p>
            <button className="button admin-refresh" onClick={logout} data-testid="button-relogin-admin">
              Se reconnecter
            </button>
          </div>
        ) : summaryError ? (
          <div className="error-state">
            <CircleAlert size={23} />
            <p>Les statistiques n&apos;ont pas pu charger.</p>
            <button className="button admin-refresh" onClick={() => refetchSummary()} data-testid="button-retry-summary">
              Réessayer
            </button>
          </div>
        ) : (
          <div className="metric-grid">
            <Metric label="Commandes totales" value={summaryLoading ? '—' : summary?.totalOrders ?? 0} detail={`${summary?.eventCount ?? 0} visites enregistrées`} />
            <Metric label="À traiter" value={summaryLoading ? '—' : summary?.newOrders ?? 0} detail="Nouvelles commandes" />
            <Metric label="Livrées" value={summaryLoading ? '—' : summary?.deliveredOrders ?? 0} detail={`${(summary?.conversionRate ?? 0).toFixed(1)}% conversion`} />
            <Metric label="Chiffre d'affaires" value={summaryLoading ? '—' : money(summary?.revenueDa ?? 0)} detail={`${summary?.confirmedOrders ?? 0} confirmées`} />
          </div>
        )}
        <section className="orders-panel">
          <div className="orders-head">
            <h2>Commandes récentes</h2>
            <select
              className="filter"
              value={filter}
              onChange={(e) => setFilter(e.target.value as 'all' | OrderStatus)}
              data-testid="select-order-filter"
            >
              <option value="all">Toutes les commandes</option>
              <option value={OrderStatus.new}>Nouvelles</option>
              <option value={OrderStatus.confirmed}>Confirmées</option>
              <option value={OrderStatus.shipped}>Expédiées</option>
              <option value={OrderStatus.delivered}>Livrées</option>
              <option value={OrderStatus.refused}>Refusées</option>
              <option value={OrderStatus.cancelled}>Annulées</option>
            </select>
          </div>
          {isAuthError ? null : ordersError ? (
            <div className="empty-orders">
              <CircleAlert size={24} />
              <p>Impossible de charger les commandes.</p>
              <button className="button admin-refresh" onClick={() => refetchOrders()} data-testid="button-retry-orders">
                Réessayer
              </button>
            </div>
          ) : ordersLoading ? (
            <div className="orders-skeleton" aria-busy="true" aria-label="Chargement des commandes">
              <div className="skeleton" style={{ height: 48 }} />
              <div className="skeleton" style={{ height: 48 }} />
              <div className="skeleton" style={{ height: 48 }} />
              <div className="skeleton" style={{ height: 48 }} />
            </div>
          ) : orders.length === 0 ? (
            <div className="empty-orders">
              <ShoppingBag size={28} />
              <p>{filter === 'all' ? 'Aucune commande pour le moment.' : 'Aucune commande dans ce filtre.'}</p>
            </div>
          ) : (
            <div className="table-scroll">
              <table className="orders-table">
                <thead>
                  <tr>
                    <th>Client</th>
                    <th>Commande</th>
                    <th>Livraison</th>
                    <th>Total</th>
                    <th>Statut</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => (
                    <tr key={order.id}>
                      <td>
                        <div className="order-name">{order.customerName}</div>
                        <div className="order-sub">{order.phone}</div>
                      </td>
                      <td>
                        <div className="order-name">#{order.orderNumber}</div>
                        <div className="order-sub">
                          {order.quantity} × {order.productName}
                        </div>
                      </td>
                      <td>
                        <div className="order-name">{order.wilaya}</div>
                        <div className="order-sub">
                          {order.commune} · {order.deliveryType === DeliveryType.home ? 'Domicile' : 'Bureau'}
                        </div>
                      </td>
                      <td className="order-name">{money(order.totalDa)}</td>
                      <td>
                        <span className={`status status-${order.status}`}>{order.status}</span>
                      </td>
                      <td>
                        <select
                          className="status-select"
                          value={order.status}
                          onChange={(e) => updateStatus(order, e.target.value as OrderStatus)}
                          disabled={updateOrder.isPending}
                          data-testid={`select-status-${order.id}`}
                        >
                          <option value={OrderStatus.new}>new</option>
                          <option value={OrderStatus.confirmed}>confirmed</option>
                          <option value={OrderStatus.shipped}>shipped</option>
                          <option value={OrderStatus.delivered}>delivered</option>
                          <option value={OrderStatus.refused}>refused</option>
                          <option value={OrderStatus.cancelled}>cancelled</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

function Metric({ label, value, detail }: { label: string; value: string | number; detail: string }) {
  return (
    <div className="metric">
      <div className="label">{label}</div>
      <div className="value">{value}</div>
      <div className="detail">{detail}</div>
    </div>
  );
}

function Router() {
  const [location] = useLocation();
  return (
    <ErrorBoundary resetKey={location}>
      <Switch>
        <Route path="/" component={LandingPage} />
        <Route path="/product/:id" component={LandingPage} />
        <Route path="/catalog" component={LegacyStorefront} />
        <Route path="/admin" component={Admin} />
        <Route component={NotFound} />
      </Switch>
    </ErrorBoundary>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

function AdminLogin({
  value,
  onChange,
  onAuthenticated,
}: {
  value: string;
  onChange: (value: string) => void;
  onAuthenticated: (token: string) => void;
}) {
  return (
    <div className="admin-shell">
      <AdminNav />
      <main className="container admin-login">
        <div className="checkout-card">
          <div className="eyebrow">Liana operations</div>
          <h1 className="display">Accès privé.</h1>
          <p>Entrez le token administrateur configuré pour cette boutique.</p>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (value.trim()) onAuthenticated(value.trim());
            }}
          >
            <input
              type="password"
              value={value}
              onChange={(event) => onChange(event.target.value)}
              placeholder="Token admin"
              autoComplete="current-password"
              required
            />
            <button className="button button-primary button-wide" type="submit">
              Ouvrir le dashboard
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
