import { randomUUID } from "node:crypto";
import { Router, type IRouter } from "express";
import { and, count, desc, eq, sql, sum } from "drizzle-orm";
import {
  CreateEventBody,
  CreateEventResponse,
  CreateOrderBody,
  CreateOrderResponse,
  GetAdminSummaryResponse,
  GetProductParams,
  GetProductResponse,
  GetStorefrontResponse,
  ListAdminOrdersQueryParams,
  ListAdminOrdersResponse,
  ListDeliveryRatesResponse,
  UpdateAdminOrderBody,
  UpdateAdminOrderParams,
  UpdateAdminOrderResponse,
} from "@workspace/api-zod";
import {
  db,
  deliveryRatesTable,
  eventsTable,
  ordersTable,
  productsTable,
} from "@workspace/db";
import { requireAdminAuth } from "../middlewares/admin-auth";
import { notifyOrderCreated } from "../lib/order-notifications";
import { isInventoryOrderStatus, planOrderTransition } from "../lib/order-transitions";
import { ensureProductSeed } from "../lib/product-seed";

const router: IRouter = Router();

const wilayaSeed = [
  ["01", "Adrar", "أدرار"],
  ["02", "Chlef", "الشلف"],
  ["03", "Laghouat", "الأغواط"],
  ["04", "Oum El Bouaghi", "أم البواقي"],
  ["05", "Batna", "باتنة"],
  ["06", "Béjaïa", "بجاية"],
  ["07", "Biskra", "بسكرة"],
  ["08", "Béchar", "بشار"],
  ["09", "Blida", "البليدة"],
  ["10", "Bouira", "البويرة"],
  ["11", "Tamanrasset", "تمنراست"],
  ["12", "Tébessa", "تبسة"],
  ["13", "Tlemcen", "تلمسان"],
  ["14", "Tiaret", "تيارت"],
  ["15", "Tizi Ouzou", "تيزي وزو"],
  ["16", "Alger", "الجزائر"],
  ["17", "Djelfa", "الجلفة"],
  ["18", "Jijel", "جيجل"],
  ["19", "Sétif", "سطيف"],
  ["20", "Saïda", "سعيدة"],
  ["21", "Skikda", "سكيكدة"],
  ["22", "Sidi Bel Abbès", "سيدي بلعباس"],
  ["23", "Annaba", "عنابة"],
  ["24", "Guelma", "قالمة"],
  ["25", "Constantine", "قسنطينة"],
  ["26", "Médéa", "المدية"],
  ["27", "Mostaganem", "مستغانم"],
  ["28", "M'Sila", "المسيلة"],
  ["29", "Mascara", "معسكر"],
  ["30", "Ouargla", "ورقلة"],
  ["31", "Oran", "وهران"],
  ["32", "El Bayadh", "البيض"],
  ["33", "Illizi", "إليزي"],
  ["34", "Bordj Bou Arréridj", "برج بوعريريج"],
  ["35", "Boumerdès", "بومرداس"],
  ["36", "El Tarf", "الطارف"],
  ["37", "Tindouf", "تندوف"],
  ["38", "Tissemsilt", "تيسمسيلت"],
  ["39", "El Oued", "الوادي"],
  ["40", "Khenchela", "خنشلة"],
  ["41", "Souk Ahras", "سوق أهراس"],
  ["42", "Tipaza", "تيبازة"],
  ["43", "Mila", "ميلة"],
  ["44", "Aïn Defla", "عين الدفلى"],
  ["45", "Naâma", "النعامة"],
  ["46", "Aïn Témouchent", "عين تموشنت"],
  ["47", "Ghardaïa", "غرداية"],
  ["48", "Relizane", "غليزان"],
  ["49", "Timimoun", "تيميمون"],
  ["50", "Bordj Badji Mokhtar", "برج باجي مختار"],
  ["51", "Ouled Djellal", "أولاد جلال"],
  ["52", "Béni Abbès", "بني عباس"],
  ["53", "In Salah", "عين صالح"],
  ["54", "In Guezzam", "عين قزام"],
  ["55", "Touggourt", "تقرت"],
  ["56", "Djanet", "جانت"],
  ["57", "El Meghaier", "المغير"],
  ["58", "El Meniaa", "المنيعة"],
] as const;

const productSeed = {
  slug: "magnetic-gym-bag",
  name: "Magnetic Gym Bag",
  nameArabic: "حقيبة رياضية بمغناطيس",
  category: "Gym & Training",
  priceDa: 3500,
  compareAtPriceDa: null,
  available: true,
  stock: 25,
  color: "Black / Noir",
  description:
    "A practical everyday bag for training days, commutes, and quick trips. The magnetic opening keeps your essentials close and easy to reach.",
  descriptionArabic:
    "حقيبة عملية للرياضة والاستعمال اليومي. الفتحة المغناطيسية تخليك توصل لأغراضك بسرعة وبطريقة منظمة.",
  highlights: [
    "Ouverture magnétique à accès rapide",
    "Port confortable en sac à dos",
    "Une couleur noire, facile à associer",
    "Paiement à la livraison partout en Algérie",
    "La matière et les dimensions seront confirmées avant le lancement",
  ],
  highlightsArabic: [
    "فتحة مغناطيسية للوصول السريع",
    "تلبسها كحقيبة ظهر بكل راحة",
    "لون أسود سهل التنسيق",
    "الدفع عند الاستلام عبر الجزائر",
    "الخامة والأبعاد قيد التأكيد قبل الإطلاق",
  ],
  imageUrls: [
    "/real_photos/1000013713.jpg",
    "/real_photos/1000013716.jpg",
    "/real_photos/1000013717.jpg",
    "/real_photos/1000013715.jpg",
    "/real_photos/1000013714.jpg",
    "/product-assets/magnetic-bag-detail.jpg",
    "/product-assets/magnetic-bag-wear.jpg",
  ],
  specs: [
    {
      label: "Material",
      value: "Textile fabric — exact composition to be confirmed",
      labelArabic: "الخامة",
      valueArabic: "قماش نسيجي — التركيبة الدقيقة قيد التأكيد",
    },
    {
      label: "Color",
      value: "Black",
      labelArabic: "اللون",
      valueArabic: "أسود",
    },
    {
      label: "Use",
      value: "Gym, training, everyday carry",
      labelArabic: "الاستعمال",
      valueArabic: "القاعة، التدريب والاستعمال اليومي",
    },
  ],
};

let seedPromise: Promise<void> | undefined;

async function ensureSeedData() {
  if (!seedPromise) {
    seedPromise = (async () => {
      await db.execute(sql`
        ALTER TABLE orders
        ADD COLUMN IF NOT EXISTS stock_reserved boolean NOT NULL DEFAULT true,
        ADD COLUMN IF NOT EXISTS return_confirmed boolean NOT NULL DEFAULT false,
        ADD COLUMN IF NOT EXISTS returned_at timestamptz;
      `);

      await ensureProductSeed(
        {
          async existsBySlug(slug) {
            const [product] = await db
              .select({ id: productsTable.id })
              .from(productsTable)
              .where(eq(productsTable.slug, slug))
              .limit(1);
            return Boolean(product);
          },
          async insertIfAbsent(product) {
            await db
              .insert(productsTable)
              .values(product)
              .onConflictDoNothing({ target: productsTable.slug });
          },
        },
        productSeed,
      );

      const existingRates = await db
        .select({ id: deliveryRatesTable.id })
        .from(deliveryRatesTable)
        .limit(1);

      if (existingRates.length === 0) {
        await db.insert(deliveryRatesTable).values(
          wilayaSeed.map(([wilayaCode, wilaya, wilayaArabic]) => ({
            wilayaCode,
            wilaya,
            wilayaArabic,
            homeDeliveryDa: ["16", "09", "35", "42"].includes(wilayaCode)
              ? 500
              : 700,
            bureauDeliveryDa: ["16", "09", "35", "42"].includes(wilayaCode)
              ? 400
              : 550,
            eta: ["16", "09", "35", "42"].includes(wilayaCode)
              ? "1–2 jours"
              : "2–5 jours",
          })),
        );
      }
    })();
  }

  try {
    await seedPromise;
  } catch (error) {
    seedPromise = undefined;
    throw error;
  }
}

function toProductResponse(product: typeof productsTable.$inferSelect) {
  return GetProductResponse.parse(product);
}

function toOrderResponse(order: typeof ordersTable.$inferSelect) {
  return CreateOrderResponse.parse(order);
}

router.get("/storefront", async (_req, res, next) => {
  try {
    await ensureSeedData();
    const [product] = await db
      .select()
      .from(productsTable)
      .where(eq(productsTable.slug, productSeed.slug))
      .limit(1);

    if (!product) {
      res.status(404).json({ error: "Storefront product is not configured" });
      return;
    }

    res.json(
      GetStorefrontResponse.parse({
        brand: "Liana",
        tagline: "Sport essentials for every move.",
        taglineArabic: "كل ما تحتاجيه للحركة، في مكان واحد.",
        phone: process.env.STORE_PHONE ?? "",
        whatsapp: process.env.STORE_WHATSAPP ?? "",
        featuredProduct: toProductResponse(product),
      }),
    );
  } catch (error) {
    next(error);
  }
});

router.get("/products/:slug", async (req, res, next) => {
  try {
    await ensureSeedData();
    const { slug } = GetProductParams.parse(req.params);
    const [product] = await db
      .select()
      .from(productsTable)
      .where(eq(productsTable.slug, slug))
      .limit(1);

    if (!product) {
      res.status(404).json({ error: "Product not found" });
      return;
    }

    res.json(toProductResponse(product));
  } catch (error) {
    next(error);
  }
});

router.get("/delivery-rates", async (_req, res, next) => {
  try {
    await ensureSeedData();
    const rates = await db
      .select()
      .from(deliveryRatesTable)
      .orderBy(deliveryRatesTable.wilayaCode);
    res.json(ListDeliveryRatesResponse.parse(rates));
  } catch (error) {
    next(error);
  }
});

router.post("/orders", async (req, res, next) => {
  try {
    await ensureSeedData();
    const parsed = CreateOrderBody.safeParse(req.body);
    if (!parsed.success || !parsed.data.consent) {
      res.status(400).json({ error: "Please complete the required order details" });
      return;
    }

    const body = parsed.data;
    const normalizedPhone = body.phone.replace(/[\s()-]/g, "");
    const hasValidPhone = /^\+?213(?:5|6|7)\d{8}$/.test(normalizedPhone)
      || /^0(?:5|6|7)\d{8}$/.test(normalizedPhone);
    const cleanAddress = body.address.trim();
    const requiresHomeAddress = body.deliveryType === "home";
    if (
      body.customerName.trim().length < 2
      || !hasValidPhone
      || body.commune.trim().length < 2
      || (requiresHomeAddress && cleanAddress.length < 4)
    ) {
      res.status(400).json({
        error:
          requiresHomeAddress && cleanAddress.length < 4
            ? "Please provide a complete delivery address for home delivery"
            : "Please provide valid customer and delivery details",
      });
      return;
    }

    const result = await db.transaction(async (tx) => {
      const [product] = await tx
        .select()
        .from(productsTable)
        .where(eq(productsTable.slug, body.productSlug))
        .limit(1);
      const [rate] = await tx
        .select()
        .from(deliveryRatesTable)
        .where(eq(deliveryRatesTable.wilayaCode, body.wilayaCode))
        .limit(1);

      if (!product || !product.available) {
        return { error: "This product is currently unavailable" as const };
      }
      if (!rate) {
        return { error: "Please choose a valid wilaya" as const };
      }

      const [reserved] = await tx
        .update(productsTable)
        .set({
          stock: sql`${productsTable.stock} - ${body.quantity}`,
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(productsTable.id, product.id),
            sql`${productsTable.stock} >= ${body.quantity}`,
          ),
        )
        .returning({ id: productsTable.id });

      if (!reserved) {
        return { error: "This product is currently unavailable" as const };
      }

      const deliveryFeeDa =
        body.deliveryType === "home"
          ? rate.homeDeliveryDa
          : rate.bureauDeliveryDa;
      const order = {
        orderNumber: `LIANA-${randomUUID().slice(0, 8).toUpperCase()}`,
        productSlug: product.slug,
        productName: product.name,
        quantity: body.quantity,
        productPriceDa: product.priceDa,
        deliveryFeeDa,
        totalDa: product.priceDa * body.quantity + deliveryFeeDa,
        customerName: body.customerName.trim(),
        phone: normalizedPhone,
        wilayaCode: rate.wilayaCode,
        wilaya: rate.wilaya,
        commune: body.commune.trim(),
        address: cleanAddress,
        deliveryType: body.deliveryType,
        status: "new",
        stockReserved: true,
        returnConfirmed: false,
        returnedAt: null,
        notes: body.notes?.trim() || null,
        internalNote: null,
        source: body.source,
        campaign: body.campaign,
      } as const;

      const [created] = await tx.insert(ordersTable).values(order).returning();
      return { order: created };
    });

    if ("error" in result) {
      res.status(400).json({ error: result.error });
      return;
    }

    // Hook for future Telegram / WhatsApp order alerts (non-blocking)
    void notifyOrderCreated(result.order);

    res.status(201).json(toOrderResponse(result.order));
  } catch (error) {
    next(error);
  }
});

router.post("/events", async (req, res, next) => {
  try {
    const parsed = CreateEventBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(202).json(CreateEventResponse.parse({ accepted: false }));
      return;
    }
    await db.insert(eventsTable).values(parsed.data);
    res.status(202).json(CreateEventResponse.parse({ accepted: true }));
  } catch (error) {
    next(error);
  }
});

router.get("/admin/orders", requireAdminAuth, async (req, res, next) => {
  try {
    await ensureSeedData();
    const parsed = ListAdminOrdersQueryParams.parse(req.query);
    const whereClause = parsed.status
      ? eq(ordersTable.status, parsed.status)
      : undefined;
    const [orders, totalRows] = await Promise.all([
      db
        .select()
        .from(ordersTable)
        .where(whereClause)
        .orderBy(desc(ordersTable.createdAt), desc(ordersTable.id))
        .limit(parsed.limit)
        .offset(parsed.offset),
      db
        .select({ value: count() })
        .from(ordersTable)
        .where(whereClause),
    ]);
    res.json(
      ListAdminOrdersResponse.parse({
        orders,
        total: Number(totalRows[0]?.value ?? 0),
      }),
    );
  } catch (error) {
    next(error);
  }
});

router.patch("/admin/orders/:id", requireAdminAuth, async (req, res, next) => {
  try {
    await ensureSeedData();
    const { id } = UpdateAdminOrderParams.parse(req.params);
    const body = UpdateAdminOrderBody.parse(req.body);

    const result = await db.transaction(async (tx) => {
      const [order] = await tx
        .select()
        .from(ordersTable)
        .where(eq(ordersTable.id, id))
        .for("update");

      if (!order) {
        return { errorStatus: 404 as const, error: "Commande introuvable." };
      }

      if (!isInventoryOrderStatus(order.status)) {
        return { errorStatus: 409 as const, error: "Le statut actuel de cette commande est invalide." };
      }
      const nextStatus = body.status ?? order.status;
      const transition = planOrderTransition(
        {
          status: order.status,
          stockReserved: order.stockReserved,
          returnConfirmed: order.returnConfirmed,
        },
        nextStatus,
        body.confirmReturn === true,
      );
      if (!transition.ok) {
        return { errorStatus: 400 as const, error: transition.error };
      }

      if (transition.inventoryAction === "restore") {
        await tx
          .update(productsTable)
          .set({
            stock: sql`${productsTable.stock} + ${order.quantity}`,
            updatedAt: new Date(),
          })
          .where(eq(productsTable.slug, order.productSlug));
      } else if (transition.inventoryAction === "reserve") {
        const [reserved] = await tx
          .update(productsTable)
          .set({
            stock: sql`${productsTable.stock} - ${order.quantity}`,
            updatedAt: new Date(),
          })
          .where(
            and(
              eq(productsTable.slug, order.productSlug),
              sql`${productsTable.stock} >= ${order.quantity}`,
            ),
          )
          .returning({ id: productsTable.id });

        if (!reserved) {
          return {
            errorStatus: 409 as const,
            error: "Stock insuffisant pour rouvrir cette commande.",
          };
        }
      }

      const returnedAt = transition.returnedAt === "now"
        ? new Date()
        : transition.returnedAt === "clear"
          ? null
          : order.returnedAt;

      const [updated] = await tx
        .update(ordersTable)
        .set({
          status: nextStatus,
          stockReserved: transition.stockReserved,
          returnConfirmed: transition.returnConfirmed,
          returnedAt,
          ...(body.internalNote !== undefined
            ? { internalNote: body.internalNote ?? null }
            : {}),
          updatedAt: new Date(),
        })
        .where(eq(ordersTable.id, id))
        .returning();

      return { order: updated };
    });

    if ("error" in result) {
      res.status(result.errorStatus).json({ error: result.error });
      return;
    }

    res.json(UpdateAdminOrderResponse.parse(result.order));
  } catch (error) {
    next(error);
  }
});

router.get("/admin/summary", requireAdminAuth, async (_req, res, next) => {
  try {
    await ensureSeedData();
    const [total] = await db.select({ value: count() }).from(ordersTable);
    const [newOrders] = await db
      .select({ value: count() })
      .from(ordersTable)
      .where(eq(ordersTable.status, "new"));
    const [confirmed] = await db
      .select({ value: count() })
      .from(ordersTable)
      .where(eq(ordersTable.status, "confirmed"));
    const [delivered] = await db
      .select({ value: count() })
      .from(ordersTable)
      .where(eq(ordersTable.status, "delivered"));
    const [refused] = await db
      .select({ value: count() })
      .from(ordersTable)
      .where(eq(ordersTable.status, "refused"));
    const [revenue] = await db
      .select({ value: sum(ordersTable.totalDa) })
      .from(ordersTable)
      .where(eq(ordersTable.status, "delivered"));
    const [views] = await db
      .select({ value: count() })
      .from(eventsTable)
      .where(
        and(
          eq(eventsTable.name, "product_view"),
          eq(eventsTable.productSlug, productSeed.slug),
        ),
      );
    const [submissions] = await db
      .select({ value: count() })
      .from(eventsTable)
      .where(eq(eventsTable.name, "order_submitted"));

    const viewCount = Number(views?.value ?? 0);
    const conversionRate =
      viewCount > 0 ? Number(submissions?.value ?? 0) / viewCount : 0;

    res.json(
      GetAdminSummaryResponse.parse({
        totalOrders: Number(total?.value ?? 0),
        newOrders: Number(newOrders?.value ?? 0),
        confirmedOrders: Number(confirmed?.value ?? 0),
        deliveredOrders: Number(delivered?.value ?? 0),
        refusedOrders: Number(refused?.value ?? 0),
        revenueDa: Number(revenue?.value ?? 0),
        conversionRate: conversionRate * 100,
        eventCount: viewCount,
      }),
    );
  } catch (error) {
    next(error);
  }
});

export default router;
