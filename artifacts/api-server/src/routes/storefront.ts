import { randomUUID } from "node:crypto";
import { Router, type IRouter } from "express";
import { and, count, desc, eq, sum } from "drizzle-orm";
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
  priceDa: 3900,
  compareAtPriceDa: null,
  available: true,
  stock: 25,
  color: "Black / Noir",
  description:
    "A practical everyday bag for training days, commutes, and quick trips. The magnetic opening keeps your essentials close and easy to reach.",
  descriptionArabic:
    "حقيبة عملية للرياضة والاستعمال اليومي. الفتحة المغناطيسية تخليك توصل لأغراضك بسرعة وبطريقة منظمة.",
  highlights: [
    "Magnetic quick-access opening",
    "Comfortable backpack carry",
    "One black color, easy to style",
    "Cash on delivery across Algeria",
  ],
  highlightsArabic: [
    "فتحة مغناطيسية للوصول السريع",
    "تلبسها كحقيبة ظهر بكل راحة",
    "لون أسود سهل التنسيق",
    "الدفع عند الاستلام عبر الجزائر",
  ],
  imageUrls: [
    "/product-assets/magnetic-bag-gym.webp",
    "/product-assets/magnetic-bag-detail.jpg",
    "/product-assets/magnetic-bag-wear.jpg",
    "/product-assets/magnetic-bag-infographic.jpg",
    "/product-assets/magnetic-bag-bottle.jpg",
    "/product-assets/magnetic-bag-rack.jpg",
    "/product-assets/magnetic-bag-night.jpg",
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
      const existingProduct = await db
        .select({ id: productsTable.id })
        .from(productsTable)
        .where(eq(productsTable.slug, productSeed.slug))
        .limit(1);

      if (existingProduct.length === 0) {
        await db.insert(productsTable).values(productSeed);
      } else {
        await db
          .update(productsTable)
          .set({
            imageUrls: productSeed.imageUrls,
            updatedAt: new Date(),
          })
          .where(eq(productsTable.slug, productSeed.slug));
      }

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

  await seedPromise;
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
        phone: "+213 000 000 000",
        whatsapp: "+213 000 000 000",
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
    const [product] = await db
      .select()
      .from(productsTable)
      .where(eq(productsTable.slug, body.productSlug))
      .limit(1);
    const [rate] = await db
      .select()
      .from(deliveryRatesTable)
      .where(eq(deliveryRatesTable.wilayaCode, body.wilayaCode))
      .limit(1);

    if (!product || !product.available || product.stock < body.quantity) {
      res.status(400).json({ error: "This product is currently unavailable" });
      return;
    }

    if (!rate) {
      res.status(400).json({ error: "Please choose a valid wilaya" });
      return;
    }

    const deliveryFeeDa =
      body.deliveryType === "home"
        ? rate.homeDeliveryDa
        : rate.bureauDeliveryDa;
    const order = {
      orderNumber: `WS-${randomUUID().slice(0, 8).toUpperCase()}`,
      productSlug: product.slug,
      productName: product.name,
      quantity: body.quantity,
      productPriceDa: product.priceDa,
      deliveryFeeDa,
      totalDa: product.priceDa * body.quantity + deliveryFeeDa,
      customerName: body.customerName.trim(),
      phone: body.phone.trim(),
      wilayaCode: rate.wilayaCode,
      wilaya: rate.wilaya,
      commune: body.commune.trim(),
      address: body.address.trim(),
      deliveryType: body.deliveryType,
      status: "new",
      notes: body.notes?.trim() || null,
      internalNote: null,
      source: body.source,
      campaign: body.campaign,
    } as const;

    const [created] = await db
      .insert(ordersTable)
      .values(order)
      .returning();
    res.status(201).json(toOrderResponse(created));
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

router.get("/admin/orders", async (req, res, next) => {
  try {
    await ensureSeedData();
    const parsed = ListAdminOrdersQueryParams.parse(req.query);
    const query = db.select().from(ordersTable).orderBy(desc(ordersTable.createdAt));
    const orders = parsed.status
      ? await query.where(eq(ordersTable.status, parsed.status)).limit(parsed.limit)
      : await query.limit(parsed.limit);
    res.json(ListAdminOrdersResponse.parse(orders));
  } catch (error) {
    next(error);
  }
});

router.patch("/admin/orders/:id", async (req, res, next) => {
  try {
    const { id } = UpdateAdminOrderParams.parse(req.params);
    const body = UpdateAdminOrderBody.parse(req.body);
    const [updated] = await db
      .update(ordersTable)
      .set({
        ...(body.status ? { status: body.status } : {}),
        ...(body.internalNote !== undefined
          ? { internalNote: body.internalNote ?? null }
          : {}),
        updatedAt: new Date(),
      })
      .where(eq(ordersTable.id, id))
      .returning();

    if (!updated) {
      res.status(404).json({ error: "Order not found" });
      return;
    }

    res.json(UpdateAdminOrderResponse.parse(updated));
  } catch (error) {
    next(error);
  }
});

router.get("/admin/summary", async (_req, res, next) => {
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
        conversionRate,
        eventCount: viewCount,
      }),
    );
  } catch (error) {
    next(error);
  }
});

export default router;