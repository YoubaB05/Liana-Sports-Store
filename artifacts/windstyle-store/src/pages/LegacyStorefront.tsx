import { useEffect } from 'react';
import { ArrowUpRight, ChevronRight, CircleAlert, PackageCheck, RefreshCw, ShieldCheck, ShoppingBag, Truck } from 'lucide-react';
import { Link } from 'wouter';
import {
  EventInputName,
  type Product,
  getGetStorefrontQueryKey,
  useCreateEvent,
  useGetStorefront,
} from '@workspace/api-client-react';
import { BAG_IMAGES } from '@/data/landing-content';

const money = (value: number) => `${new Intl.NumberFormat('fr-DZ').format(value)} DA`;

function LegacyBrand() {
  return (
    <Link href="/" className="brand" data-testid="link-brand">
      <span className="brand-wordmark">
        Liana<span style={{ color: 'hsl(var(--primary))' }}>.</span>
      </span>
    </Link>
  );
}

function LegacyNav() {
  return (
    <header>
      <div className="container nav">
        <LegacyBrand />
        <nav className="nav-links">
          <Link href="/" data-testid="link-nav-product">
            Magnetic Gym Bag
          </Link>
          <Link href="/#categories" data-testid="link-nav-categories">
            Les essentiels
          </Link>
        </nav>
      </div>
    </header>
  );
}

function ProductArt({ product, className = '', src }: { product?: Product; className?: string; src?: string }) {
  const image = src || BAG_IMAGES[0] || product?.imageUrls?.[0];
  return (
    <div className={className}>
      {image ? <img src={image} alt={product?.nameArabic || 'Liana magnetic gym bag'} /> : <div className="bag-shape" />}
    </div>
  );
}

/**
 * Legacy multi-product storefront preserved per project history.
 * Hidden/deprioritized in favor of the single-product Magnetic Gym Bag landing page on `/`.
 */
export function LegacyStorefront() {
  const { data: storefront, isLoading, isError, refetch } = useGetStorefront({
    query: { queryKey: getGetStorefrontQueryKey() },
  });
  const product = storefront?.featuredProduct;
  const track = useCreateEvent();

  useEffect(() => {
    track.mutate({
      data: {
        name: EventInputName.page_view,
        productSlug: null,
        path: '/catalog',
        source: null,
        campaign: null,
        metadata: null,
      },
    });
  }, []);

  if (isLoading) {
    return (
      <div className="page-shell">
        <LegacyNav />
        <main className="container hero">
          <div className="skeleton" style={{ height: 470 }} />
        </main>
      </div>
    );
  }

  if (isError || !product) {
    return (
      <div className="page-shell">
        <LegacyNav />
        <main className="container error-state" style={{ marginTop: 90 }}>
          <CircleAlert size={30} />
          <h2>Boutique momentanément indisponible</h2>
          <p>Réessayez dans quelques instants.</p>
          <button className="button button-primary" onClick={() => refetch()} data-testid="button-retry-storefront">
            <RefreshCw size={15} /> Réessayer
          </button>
        </main>
      </div>
    );
  }

  return (
    <div className="page-shell fade-in">
      <LegacyNav />
      <main>
        <section className="hero">
          <div className="container hero-grid">
            <div className="hero-copy">
              <div className="eyebrow">Liana · accessoires de sport</div>
              <h1 className="display">
                Bougez librement.
                <br />
                <em>Vivez pleinement.</em>
              </h1>
              <p>Des accessoires sportifs pensés pour accompagner chaque mouvement, du quotidien à l&apos;entraînement.</p>
              <div className="hero-actions">
                <a href="#categories" className="button button-primary" data-testid="button-hero-discover">
                  Découvrir Liana <ArrowUpRight size={17} />
                </a>
                <Link href="/" className="button button-ghost" data-testid="button-hero-shop">
                  Voir le premier produit <ChevronRight size={17} />
                </Link>
              </div>
              <div className="hero-note">
                <ShieldCheck size={15} /> Paiement à la livraison · Livraison partout en Algérie
              </div>
            </div>
            <div className="visual-wrap">
              <div className="visual-card">
                <ProductArt product={product} src={BAG_IMAGES[0]} />
                <div className="visual-sticker">
                  FIRST DROP
                  <br />
                  {money(product.priceDa)}
                </div>
              </div>
            </div>
          </div>
        </section>
        <div className="trust-strip">
          <div className="container trust-grid">
            <div className="trust-item">
              <Truck size={19} />
              <span>Livraison à domicile ou bureau</span>
            </div>
            <div className="trust-item">
              <ShieldCheck size={19} />
              <span>Paiement à la livraison, sans risque</span>
            </div>
            <div className="trust-item">
              <PackageCheck size={19} />
              <span>Produit vérifié avant expédition</span>
            </div>
          </div>
        </div>
        <section className="section" id="categories">
          <div className="container">
            <div className="section-head">
              <div>
                <div className="eyebrow">La boutique, en mouvement</div>
                <h2 className="display">
                  Un accessoire
                  <br />
                  pour chaque rythme.
                </h2>
              </div>
              <p>Liana réunit des essentiels qui rendent vos journées plus simples.</p>
            </div>
            <div className="category-grid">
              <Link href="/" className="category-card" data-testid="card-category-training">
                <div>
                  <div className="category-number">01 / MAINTENANT</div>
                  <h3>
                    Essentiels
                    <br />
                    d&apos;entraînement
                  </h3>
                  <p>Le sac magnétique · disponible</p>
                </div>
                <span className="category-arrow">
                  <ArrowUpRight size={17} />
                </span>
              </Link>
              <div className="category-card" data-testid="card-category-recovery">
                <div>
                  <div className="category-number">02 / BIENTÔT</div>
                  <h3>
                    Récupération
                    <br />
                    et bien-être
                  </h3>
                  <p>Disponible prochainement</p>
                </div>
                <span className="category-arrow">
                  <ArrowUpRight size={17} />
                </span>
              </div>
              <div className="category-card" data-testid="card-category-travel">
                <div>
                  <div className="category-number">03 / BIENTÔT</div>
                  <h3>
                    Mobilité
                    <br />
                    et voyage
                  </h3>
                  <p>Disponible prochainement</p>
                </div>
                <span className="category-arrow">
                  <ArrowUpRight size={17} />
                </span>
              </div>
            </div>
          </div>
        </section>
        <section className="section" style={{ paddingTop: 4 }}>
          <div className="container">
            <div className="product-teaser">
              <div className="teaser-art">
                <ProductArt product={product} src={BAG_IMAGES[2]} />
              </div>
              <div className="teaser-copy">
                <div className="eyebrow">La première pièce Liana</div>
                <h3 className="display">Sac de sport magnétique</h3>
                <p>{product.descriptionArabic || product.description}</p>
                <div className="price-row">
                  <span className="price">{money(product.priceDa)}</span>
                </div>
                <Link href="/" className="button button-primary" data-testid="button-teaser-order">
                  Découvrir le sac <ShoppingBag size={16} />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>
      <footer className="footer">
        <div className="container footer-inner">
          <span>© 2026 Liana. Alger, Algérie.</span>
          <span>COD disponible</span>
        </div>
      </footer>
    </div>
  );
}
