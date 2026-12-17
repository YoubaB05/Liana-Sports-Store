import { useEffect, useState } from 'react';
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import {
  Archive,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Eye,
  PackageCheck,
  Phone,
  RefreshCw,
  RotateCcw,
  Search,
  ShoppingBag,
  X,
} from 'lucide-react';
import { Link, Route, Switch, useLocation, Router as WouterRouter } from 'wouter';
import {
  DeliveryType,
  OrderStatus,
  type Order,
  getListAdminOrderStatusHistoryQueryKey,
  getGetAdminSummaryQueryKey,
  getListAdminOrdersQueryKey,
  useArchiveAdminOrder,
  useConfirmAdminOrderInventoryReturn,
  useGetAdminSummary,
  useListAdminOrderStatusHistory,
  useListAdminOrders,
  useReleaseAdminOrderInventory,
  useReserveAdminOrderInventory,
  useRestoreAdminOrder,
  useUpdateAdminOrder,
  setBaseUrl,
  setAuthTokenGetter,
} from '@workspace/api-client-react';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { useToast } from '@/hooks/use-toast';
import { LandingPage } from '@/pages/LandingPage';
import { LegacyStorefront } from '@/pages/LegacyStorefront';
import NotFound from '@/pages/not-found';

const queryClient = new QueryClient();
const money = (value: number) => `${new Intl.NumberFormat('fr-DZ').format(value)} DA`;
const formatDateTime = (iso: string) =>
  new Intl.DateTimeFormat('fr-DZ', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(iso));
const ADMIN_TOKEN_KEY = 'liana_admin_token';
const PAGE_SIZE = 25;
const AUTO_REFRESH_MS = 30_000;

const STATUS_LABELS: Record<OrderStatus, string> = {
  [OrderStatus.new]: 'Nouvelle',
  [OrderStatus.confirmed]: 'Confirmée',
  [OrderStatus.shipped]: 'Expédiée',
  [OrderStatus.delivered]: 'Livrée',
  [OrderStatus.refused]: 'Refusée',
  [OrderStatus.cancelled]: 'Annulée',
};

function getApiErrorMessage(error: unknown, fallback: string): string {
  if (typeof error === 'object' && error !== null) {
    if ('data' in error && typeof error.data === 'object' && error.data !== null && 'error' in error.data && typeof error.data.error === 'string') {
      return error.data.error;
    }
    if ('message' in error && typeof error.message === 'string' && error.message.trim()) {
      return error.message;
    }
  }
  return fallback;
}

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
  const [view, setView] = useState<'active' | 'archived' | 'all'>('active');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const params = {
    limit: PAGE_SIZE,
    offset: page * PAGE_SIZE,
    view,
    ...(filter === 'all' ? {} : { status: filter }),
    ...(search.trim() ? { q: search.trim() } : {}),
  };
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
      refetchInterval: isAuthenticated ? AUTO_REFRESH_MS : false,
      refetchIntervalInBackground: false,
    },
  });
  const {
    data: ordersPage,
    isLoading: ordersLoading,
    isError: ordersError,
    error: ordersErrorObj,
    refetch: refetchOrders,
  } = useListAdminOrders(params, {
    query: {
      queryKey: getListAdminOrdersQueryKey(params),
      enabled: isAuthenticated,
      retry: shouldRetryAdminQuery,
      refetchInterval: isAuthenticated ? AUTO_REFRESH_MS : false,
      refetchIntervalInBackground: false,
    },
  });
  const orders = ordersPage?.orders ?? [];
  const totalOrders = ordersPage?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalOrders / PAGE_SIZE));
  const updateOrder = useUpdateAdminOrder();
  const releaseInventory = useReleaseAdminOrderInventory();
  const confirmInventoryReturn = useConfirmAdminOrderInventoryReturn();
  const reserveInventory = useReserveAdminOrderInventory();
  const archiveOrder = useArchiveAdminOrder();
  const restoreOrder = useRestoreAdminOrder();

  useEffect(() => {
    document.documentElement.lang = 'fr';
    document.documentElement.dir = 'ltr';
  }, []);

  useEffect(() => {
    setPage(0);
  }, [filter, view, search]);

  useEffect(() => {
    if (selectedOrder) {
      const fresh = orders.find((o) => o.id === selectedOrder.id);
      if (fresh) setSelectedOrder(fresh);
    }
  }, [orders, selectedOrder]);

  const logout = () => {
    window.localStorage.removeItem(ADMIN_TOKEN_KEY);
    setToken('');
    setSelectedOrder(null);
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

  const updateStatus = (order: Order, status: OrderStatus) => {
    if (status === order.status) return;
    const reason = window.prompt(
      `Motif facultatif pour le changement ${STATUS_LABELS[order.status]} → ${STATUS_LABELS[status]} :`,
      '',
    );
    if (reason === null) return;
    if (!window.confirm(
      `Confirmer le changement de statut de #${order.orderNumber} : ${STATUS_LABELS[order.status]} → ${STATUS_LABELS[status]} ? Aucun stock ne sera modifié.`,
    )) return;

    setFeedback(null);
    updateOrder.mutate(
      { id: order.id, data: { status, reason: reason.trim() || null } },
      {
        onSuccess: (updated) => {
          const msg = `Commande #${updated.orderNumber} mise à jour : ${STATUS_LABELS[updated.status]}.`;
          setFeedback({ type: 'success', message: msg });
          toast({ title: 'Statut mis à jour', description: msg });
          if (selectedOrder?.id === updated.id) setSelectedOrder(updated);
          queryClient.invalidateQueries({ queryKey: getListAdminOrdersQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetAdminSummaryQueryKey() });
          queryClient.invalidateQueries({ queryKey: getListAdminOrderStatusHistoryQueryKey(updated.id) });
        },
        onError: (err) => {
          const msg = getApiErrorMessage(err, 'Impossible de mettre à jour le statut.');
          setFeedback({ type: 'error', message: msg });
          toast({ title: 'Erreur de mise à jour', description: msg, variant: 'destructive' });
        },
      },
    );
  };

  const updateInventory = (
    order: Order,
    operation: 'release' | 'return' | 'reserve',
  ) => {
    const confirmation = operation === 'release'
      ? 'Confirmer que le produit n’a pas été expédié (ou est physiquement disponible), puis remettre sa quantité en stock ?'
      : operation === 'return'
        ? 'Confirmer que le produit expédié a physiquement été retourné, puis le remettre en stock ?'
        : 'Réserver une unité de stock pour cette commande ?';
    if (!window.confirm(confirmation)) return;

    setFeedback(null);
    const onSuccess = (updated: Order) => {
      const description = operation === 'release'
        ? `Réservation libérée pour #${updated.orderNumber}.`
        : operation === 'return'
          ? `Retour physique confirmé pour #${updated.orderNumber}.`
          : `Stock réservé pour #${updated.orderNumber}.`;
      setFeedback({ type: 'success', message: description });
      toast({ title: 'Inventaire mis à jour', description });
      if (selectedOrder?.id === updated.id) setSelectedOrder(updated);
      queryClient.invalidateQueries({ queryKey: getListAdminOrdersQueryKey() });
      queryClient.invalidateQueries({ queryKey: getListAdminOrderStatusHistoryQueryKey(updated.id) });
    };
    const onError = (err: unknown) => {
      const message = getApiErrorMessage(err, 'Impossible de mettre à jour le stock.');
      setFeedback({ type: 'error', message });
      toast({ title: 'Erreur', description: message, variant: 'destructive' });
    };

    const callbacks = { onSuccess, onError };
    if (operation === 'release') {
      releaseInventory.mutate({ id: order.id }, callbacks);
    } else if (operation === 'return') {
      confirmInventoryReturn.mutate({ id: order.id }, callbacks);
    } else {
      reserveInventory.mutate({ id: order.id }, callbacks);
    }
  };

  const updateArchive = (order: Order, archived: boolean) => {
    if (!window.confirm(
      archived
        ? `Archiver #${order.orderNumber} ? Le statut et le stock resteront inchangés.`
        : `Restaurer #${order.orderNumber} dans les commandes actives ?`,
    )) return;

    const onSuccess = (updated: Order) => {
      const message = archived
        ? `Commande #${updated.orderNumber} archivée.`
        : `Commande #${updated.orderNumber} restaurée.`;
      setFeedback({ type: 'success', message });
      toast({ title: archived ? 'Commande archivée' : 'Commande restaurée', description: message });
      setSelectedOrder(null);
      queryClient.invalidateQueries({ queryKey: getListAdminOrdersQueryKey() });
    };
    const onError = (err: unknown) => {
      const message = getApiErrorMessage(err, 'Impossible de modifier l’archivage.');
      setFeedback({ type: 'error', message });
      toast({ title: 'Erreur', description: message, variant: 'destructive' });
    };
    const callbacks = { onSuccess, onError };
    if (archived) archiveOrder.mutate({ id: order.id }, callbacks);
    else restoreOrder.mutate({ id: order.id }, callbacks);
  };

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
            <span className="admin-auto-badge" title="Actualisation automatique toutes les 30 secondes">
              Auto · 30s
            </span>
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
            <h2>Commandes ({totalOrders})</h2>
            <div className="admin-order-filters">
              <label className="admin-search">
                <Search size={15} aria-hidden="true" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Client, téléphone ou numéro"
                  aria-label="Rechercher une commande"
                  data-testid="input-order-search"
                />
              </label>
              <select
                className="filter"
                value={filter}
                onChange={(e) => setFilter(e.target.value as 'all' | OrderStatus)}
                data-testid="select-order-filter"
                aria-label="Filtrer par statut"
              >
                <option value="all">Tous les statuts</option>
                <option value={OrderStatus.new}>Nouvelles</option>
                <option value={OrderStatus.confirmed}>Confirmées</option>
                <option value={OrderStatus.shipped}>Expédiées</option>
                <option value={OrderStatus.delivered}>Livrées</option>
                <option value={OrderStatus.refused}>Refusées</option>
                <option value={OrderStatus.cancelled}>Annulées</option>
              </select>
            </div>
          </div>
          <div className="admin-order-tabs" role="tablist" aria-label="Vue des commandes">
            {([
              ['active', 'Actives'],
              ['archived', 'Archivées'],
              ['all', 'Toutes'],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={view === key}
                className={view === key ? 'admin-order-tab selected' : 'admin-order-tab'}
                onClick={() => setView(key)}
                data-testid={`tab-orders-${key}`}
              >
                {label} ({ordersPage?.viewCounts[key] ?? 0})
              </button>
            ))}
          </div>
          {feedback && (
            <div
              className={`admin-feedback ${feedback.type === 'error' ? 'admin-feedback-error' : 'admin-feedback-success'}`}
              role="status"
            >
              <span>{feedback.message}</span>
              <button type="button" onClick={() => setFeedback(null)} aria-label="Fermer">
                <X size={14} />
              </button>
            </div>
          )}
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
              <p>
                {search.trim() || filter !== 'all'
                  ? 'Aucune commande ne correspond à ces filtres.'
                  : view === 'archived'
                    ? 'Aucune commande archivée.'
                    : view === 'all'
                      ? 'Aucune commande pour le moment.'
                      : 'Aucune commande active.'}
              </p>
            </div>
          ) : (
            <>
              <div className="table-scroll">
                <table className="orders-table">
                  <thead>
                    <tr>
                      <th>Client</th>
                      <th>Commande</th>
                      <th>Livraison</th>
                      <th>Total</th>
                      <th>Statut</th>
                      <th>Inventaire</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((order) => (
                      <tr key={order.id}>
                        <td>
                          <div className="order-name">{order.customerName}</div>
                          <div className="order-sub">
                            <a href={`tel:${order.phone}`} className="admin-phone-link">
                              {order.phone}
                            </a>
                          </div>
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
                            {order.commune} · {order.deliveryType === DeliveryType.home ? 'À domicile' : 'Stop Desk'}
                          </div>
                        </td>
                        <td className="order-name">{money(order.totalDa)}</td>
                        <td>
                          <span className={`status status-${order.status}`}>
                            {STATUS_LABELS[order.status]}
                          </span>
                        </td>
                        <td>
                          <span className="order-sub">
                            {order.stockReserved === null
                              ? 'État inconnu'
                              : order.stockReserved
                                ? 'Réservé'
                                : order.returnConfirmed
                                  ? 'Retour physique confirmé'
                                  : 'Réservation libérée'}
                          </span>
                        </td>
                        <td>
                          <div className="admin-row-actions">
                            <select
                              className="status-select"
                              value={order.status}
                              onChange={(e) => updateStatus(order, e.target.value as OrderStatus)}
                              disabled={updateOrder.isPending || archiveOrder.isPending || restoreOrder.isPending}
                              aria-label={`Statut actuel : ${STATUS_LABELS[order.status]}`}
                              data-testid={`select-status-${order.id}`}
                            >
                              {Object.values(OrderStatus).map((status) => (
                                <option key={status} value={status}>{STATUS_LABELS[status]}</option>
                              ))}
                            </select>
                            <button
                              type="button"
                              className="admin-icon-btn"
                              onClick={() => updateArchive(order, order.archivedAt === null)}
                              disabled={archiveOrder.isPending || restoreOrder.isPending}
                              title={order.archivedAt === null ? 'Archiver sans modifier statut ni stock' : 'Restaurer dans les commandes actives'}
                              data-testid={`${order.archivedAt === null ? 'button-archive' : 'button-restore'}-${order.id}`}
                            >
                              {order.archivedAt === null
                                ? <><Archive size={14} /> Archiver</>
                                : <><RotateCcw size={14} /> Restaurer</>}
                            </button>
                            <button
                              type="button"
                              className="admin-icon-btn"
                              onClick={() => setSelectedOrder(order)}
                              data-testid={`button-order-details-${order.id}`}
                            >
                              <Eye size={14} /> Détails
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="admin-pagination">
                <button
                  type="button"
                  className="button admin-refresh"
                  disabled={page === 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  data-testid="button-prev-page"
                >
                  <ChevronLeft size={15} /> Précédent
                </button>
                <span className="admin-page-info">
                  Page {page + 1} sur {totalPages} · {totalOrders} commande{totalOrders > 1 ? 's' : ''}
                </span>
                <button
                  type="button"
                  className="button admin-refresh"
                  disabled={page + 1 >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  data-testid="button-next-page"
                >
                  Suivant <ChevronRight size={15} />
                </button>
              </div>
            </>
          )}
        </section>
      </main>
      {selectedOrder && (
        <OrderDetailsModal
          order={selectedOrder}
          isPending={
            updateOrder.isPending
            || releaseInventory.isPending
            || confirmInventoryReturn.isPending
            || reserveInventory.isPending
            || archiveOrder.isPending
            || restoreOrder.isPending
          }
          onClose={() => setSelectedOrder(null)}
          onUpdateStatus={(status) => updateStatus(selectedOrder, status)}
          onInventoryOperation={(operation) => updateInventory(selectedOrder, operation)}
          onArchive={() => updateArchive(selectedOrder, selectedOrder.archivedAt === null)}
        />
      )}
    </div>
  );
}

function OrderDetailsModal({
  order,
  isPending,
  onClose,
  onUpdateStatus,
  onInventoryOperation,
  onArchive,
}: {
  order: Order;
  isPending: boolean;
  onClose: () => void;
  onUpdateStatus: (status: OrderStatus) => void;
  onInventoryOperation: (operation: 'release' | 'return' | 'reserve') => void;
  onArchive: () => void;
}) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const { data: statusHistory, isLoading: statusHistoryLoading, isError: statusHistoryError } =
    useListAdminOrderStatusHistory(order.id);
  const dispatchedStatuses: OrderStatus[] = [
    OrderStatus.shipped,
    OrderStatus.delivered,
    OrderStatus.refused,
  ];
  const hasDispatched =
    dispatchedStatuses.includes(order.status)
    || Boolean(statusHistory?.some((entry) =>
      dispatchedStatuses.includes(entry.previousStatus)
      || dispatchedStatuses.includes(entry.newStatus),
    ));
  const canReleaseInventory = order.stockReserved === true
    && (!hasDispatched || order.returnConfirmed);
  const canConfirmReturn = order.stockReserved === true && hasDispatched;
  const canReserveInventory = order.stockReserved === false
    && (order.status === OrderStatus.new || order.status === OrderStatus.confirmed)
    && (!hasDispatched || order.returnConfirmed);
  const inventoryLabel = order.stockReserved === null
    ? 'État du stock inconnu — aucune opération autorisée'
    : order.stockReserved
      ? 'Stock réservé'
      : order.returnConfirmed
        ? 'Retour physique confirmé; stock disponible'
        : 'Réservation libérée; stock disponible';

  return (
    <div
      className="admin-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-modal-title"
      onClick={onClose}
    >
      <div className="admin-modal" onClick={(e) => e.stopPropagation()}>
        <div className="admin-modal-head">
          <div>
            <div className="eyebrow">Détails de la commande</div>
            <h2 id="order-modal-title">#{order.orderNumber}</h2>
            <p className="admin-modal-date">Créée le {formatDateTime(order.createdAt)}</p>
          </div>
          <div className="admin-row-actions">
            <button type="button" className="admin-icon-btn" onClick={onArchive} disabled={isPending}>
              {order.archivedAt === null
                ? <><Archive size={14} /> Archiver</>
                : <><RotateCcw size={14} /> Restaurer</>}
            </button>
            <button
              type="button"
              className="admin-icon-btn"
              onClick={onClose}
              aria-label="Fermer"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="admin-modal-grid">
          <div className="admin-detail-card">
            <span className="admin-detail-label">Client</span>
            <strong>{order.customerName}</strong>
            <a href={`tel:${order.phone}`} className="admin-phone-pill">
              <Phone size={13} /> {order.phone}
            </a>
          </div>

          <div className="admin-detail-card">
            <span className="admin-detail-label">Statut actuel</span>
            <div className="admin-detail-status-row">
              <span className={`status status-${order.status}`}>
                {STATUS_LABELS[order.status]}
              </span>
              <select
                className="status-select"
                value={order.status}
                onChange={(e) => onUpdateStatus(e.target.value as OrderStatus)}
                disabled={isPending}
                aria-label={`Statut actuel : ${STATUS_LABELS[order.status]}`}
              >
                {Object.values(OrderStatus).map((status) => (
                  <option key={status} value={status}>{STATUS_LABELS[status]}</option>
                ))}
              </select>
            </div>
            <span className="admin-detail-sub">{inventoryLabel}</span>
            {canReleaseInventory && (
              <button
                type="button"
                className="admin-icon-btn"
                onClick={() => onInventoryOperation('release')}
                disabled={isPending}
                data-testid={`button-release-stock-${order.id}`}
              >
                <PackageCheck size={14} /> Libérer la réservation (+{order.quantity})
              </button>
            )}
            {canConfirmReturn && (
              <button
                type="button"
                className="admin-icon-btn admin-return-btn"
                onClick={() => onInventoryOperation('return')}
                disabled={isPending}
                data-testid={`button-confirm-return-${order.id}`}
              >
                <PackageCheck size={14} /> Confirmer le retour physique (+{order.quantity})
              </button>
            )}
            {canReserveInventory && (
              <button
                type="button"
                className="admin-icon-btn"
                onClick={() => onInventoryOperation('reserve')}
                disabled={isPending}
                data-testid={`button-reserve-stock-${order.id}`}
              >
                Réserver à nouveau (−{order.quantity})
              </button>
            )}
          </div>

          <div className="admin-detail-card">
            <span className="admin-detail-label">Produit &amp; Quantité</span>
            <strong>{order.productName} × {order.quantity}</strong>
            <span className="admin-detail-sub">Prix unitaire : {money(order.productPriceDa)}</span>
          </div>

          <div className="admin-detail-card">
            <span className="admin-detail-label">Montant</span>
            <span className="admin-detail-sub">Sous-total : {money(order.productPriceDa * order.quantity)}</span>
            <span className="admin-detail-sub">Frais de livraison : {money(order.deliveryFeeDa)}</span>
            <strong className="admin-detail-total">Total final : {money(order.totalDa)}</strong>
          </div>

          <div className="admin-detail-card admin-detail-full">
            <span className="admin-detail-label">Livraison</span>
            <strong>
              {order.deliveryType === DeliveryType.home ? 'À domicile' : 'Bureau (Stop Desk)'} — {order.wilayaCode} {order.wilaya}, {order.commune}
            </strong>
            <p className="admin-detail-address">
              {order.address.trim() ? order.address : 'Aucune adresse renseignée (Stop Desk)'}
            </p>
          </div>

          <div className="admin-detail-card admin-detail-full">
            <span className="admin-detail-label">Notes client</span>
            <p className="admin-detail-address">
              {order.notes?.trim() ? order.notes : 'Aucune note client'}
            </p>
          </div>

          <div className="admin-detail-card admin-detail-full">
            <span className="admin-detail-label">Historique des statuts</span>
            {statusHistoryLoading ? (
              <span className="admin-detail-sub">Chargement…</span>
            ) : statusHistoryError ? (
              <span className="admin-detail-sub" role="alert">Impossible de charger l’historique.</span>
            ) : statusHistory?.length ? (
              <ol className="admin-status-history">
                {statusHistory.map((entry) => (
                  <li key={entry.id}>
                    <strong>
                      {STATUS_LABELS[entry.previousStatus]} → {STATUS_LABELS[entry.newStatus]}
                    </strong>
                    <span>{formatDateTime(entry.changedAt)} · {entry.adminActor}</span>
                    {entry.reason && <span>Motif : {entry.reason}</span>}
                  </li>
                ))}
              </ol>
            ) : (
              <span className="admin-detail-sub">Aucun changement enregistré depuis l’activation de l’historique.</span>
            )}
          </div>
        </div>
      </div>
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
