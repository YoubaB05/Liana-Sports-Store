import type { DeliveryRate } from '@workspace/api-client-react';

export type Lang = 'ar' | 'fr';

export const PRODUCT_SLUG = 'magnetic-gym-bag';
export const DEFAULT_PRICE_DA = 3500;

/**
 * Real product photos uploaded to /public/real_photos/ lead first,
 * followed by complementary lifestyle/detail shots from /public/product-assets/.
 */
export const BAG_IMAGES = [
  '/real_photos/1000013713.jpg',
  '/real_photos/1000013716.jpg',
  '/real_photos/1000013717.jpg',
  '/real_photos/1000013715.jpg',
  '/real_photos/1000013714.jpg',
  '/product-assets/magnetic-bag-detail.jpg',
  '/product-assets/magnetic-bag-wear.jpg',
] as const;

/**
 * Hero action media slot.
 * Replace `videoUrl` (mp4/webm) or `gifUrl` when you record your magnet-in-action clip.
 * When empty, the hero displays the real product photo gallery immediately above the fold
 * with an unobtrusive "Video / GIF slot" indicator pill on the first slide.
 */
export const HERO_MEDIA_CONFIG = {
  videoUrl: '', // PLACEHOLDER: e.g. '/real_photos/magnet-demo.mp4'
  gifUrl: '', // PLACEHOLDER: e.g. '/real_photos/magnet-demo.gif'
  posterUrl: '/real_photos/1000013713.jpg',
};

const WILAYA_LIST: ReadonlyArray<[string, string, string]> = [
  ['01', 'Adrar', 'أدرار'],
  ['02', 'Chlef', 'الشلف'],
  ['03', 'Laghouat', 'الأغواط'],
  ['04', 'Oum El Bouaghi', 'أم البواقي'],
  ['05', 'Batna', 'باتنة'],
  ['06', 'Béjaïa', 'بجاية'],
  ['07', 'Biskra', 'بسكرة'],
  ['08', 'Béchar', 'بشار'],
  ['09', 'Blida', 'البليدة'],
  ['10', 'Bouira', 'البويرة'],
  ['11', 'Tamanrasset', 'تمنراست'],
  ['12', 'Tébessa', 'تبسة'],
  ['13', 'Tlemcen', 'تلمسان'],
  ['14', 'Tiaret', 'تيارت'],
  ['15', 'Tizi Ouzou', 'تيزي وزو'],
  ['16', 'Alger', 'الجزائر'],
  ['17', 'Djelfa', 'الجلفة'],
  ['18', 'Jijel', 'جيجل'],
  ['19', 'Sétif', 'سطيف'],
  ['20', 'Saïda', 'سعيدة'],
  ['21', 'Skikda', 'سكيكدة'],
  ['22', 'Sidi Bel Abbès', 'سيدي بلعباس'],
  ['23', 'Annaba', 'عنابة'],
  ['24', 'Guelma', 'قالمة'],
  ['25', 'Constantine', 'قسنطينة'],
  ['26', 'Médéa', 'المدية'],
  ['27', 'Mostaganem', 'مستغانم'],
  ['28', "M'Sila", 'المسيلة'],
  ['29', 'Mascara', 'معسكر'],
  ['30', 'Ouargla', 'ورقلة'],
  ['31', 'Oran', 'وهران'],
  ['32', 'El Bayadh', 'البيض'],
  ['33', 'Illizi', 'إليزي'],
  ['34', 'Bordj Bou Arréridj', 'برج بوعريريج'],
  ['35', 'Boumerdès', 'بومرداس'],
  ['36', 'El Tarf', 'الطارف'],
  ['37', 'Tindouf', 'تندوف'],
  ['38', 'Tissemsilt', 'تيسمسيلت'],
  ['39', 'El Oued', 'الوادي'],
  ['40', 'Khenchela', 'خنشلة'],
  ['41', 'Souk Ahras', 'سوق أهراس'],
  ['42', 'Tipaza', 'تيبازة'],
  ['43', 'Mila', 'ميلة'],
  ['44', 'Aïn Defla', 'عين الدفلى'],
  ['45', 'Naâma', 'النعامة'],
  ['46', 'Aïn Témouchent', 'عين تموشنت'],
  ['47', 'Ghardaïa', 'غرداية'],
  ['48', 'Relizane', 'غليزان'],
  ['49', 'Timimoun', 'تيميمون'],
  ['50', 'Bordj Badji Mokhtar', 'برج باجي مختار'],
  ['51', 'Ouled Djellal', 'أولاد جلال'],
  ['52', 'Béni Abbès', 'بني عباس'],
  ['53', 'In Salah', 'عين صالح'],
  ['54', 'In Guezzam', 'عين قزام'],
  ['55', 'Touggourt', 'تقرت'],
  ['56', 'Djanet', 'جانت'],
  ['57', 'El Meghaier', 'المغير'],
  ['58', 'El Meniaa', 'المنيعة'],
];

/**
 * Instant fallback rates while /api/delivery-rates loads (or during Render cold start).
 */
export const FALLBACK_DELIVERY_RATES: DeliveryRate[] = WILAYA_LIST.map(
  ([wilayaCode, wilaya, wilayaArabic]) => {
    const isCenter = ['16', '09', '35', '42'].includes(wilayaCode);
    return {
      wilayaCode,
      wilaya,
      wilayaArabic,
      homeDeliveryDa: isCenter ? 500 : 700,
      bureauDeliveryDa: isCenter ? 400 : 550,
      eta: isCenter ? '1–2 jours' : '2–5 jours',
    };
  },
);

export const COPY = {
  ar: {
    pageTitle: 'حقيبة الجيم المغناطيسية — 3500 دج | الدفع عند الاستلام — Liana',
    langSwitch: 'FR',
    headerCta: 'اطلب الآن',
    heroBadge: 'الدفع عند الاستلام · 58 ولاية',
    heroTitle: 'حقيبة الجيم المغناطيسية',
    heroSub: 'تلصق بقوة في آلات لاصال وتهز قرعتك وتيليفونك بعيد على الأرض.',
    priceNote: 'توصيل سريع 2–5 أيام',
    heroCta: 'اطلب الآن — 3,500 دج',
    videoSlotPill: 'مكان فيديو / GIF تجربة المغناطيس',
    realPhotosTag: 'صور حقيقية للمنتج',
    trustItems: {
      cod: 'الدفع عند الاستلام',
      wilayas: '58 ولاية',
      eta: '2–5 أيام',
      returns: 'استبدال 7 أيام',
    },
    benefitsTitle: 'علاش يشريوها الرياضيين؟',
    benefits: [
      {
        title: 'مغناطيس قوي',
        desc: 'يثبت على أي آلة حديد حتى بالقرعة معمرة.',
      },
      {
        title: 'حماية من الأرض',
        desc: 'التيليفون والقرعة يبقاو نضاف وبعاد على الغبار.',
      },
      {
        title: 'كل شي قدام يدك',
        desc: 'جيب للهاتف، السماعات، والمفاتيح في ثانية.',
      },
      {
        title: 'خفيفة وأنيقة',
        desc: 'لون أسود عملي للرياضة والخرجات اليومية.',
      },
    ],
    howTitle: 'كيفاش تخدم؟',
    howSteps: [
      { step: '1', title: 'حط أغراضك', desc: 'القرعة، الهاتف، والمفاتيح.' },
      { step: '2', title: 'لصّقها في الماشينة', desc: 'تثبت في ثانية على الحديد.' },
      { step: '3', title: 'تدرّب براحتك', desc: 'أغراضك نظيفة وقدام عينك.' },
    ],
    featuresTitle: 'واش ترفد والمواصفات',
    featuresFlatlayCaption: 'صورة حقيقية: ترفد قرعة ماء 1 لتر، هاتف، ساعة، باور بانك، سماعات ومفاتيح',
    featuresList: [
      'مغناطيس مدمج قوي (قوة التحمل قيد التأكيد)',
      'حامل قارورة ماء برباط محكم + جيب جانبي للهاتف',
      'جيوب بسحّاب للسماعات، البطاقات والمفاتيح',
      'حزام كتف قابل للتعديل + مقبض يد',
      'قماش أسود عملي (الأبعاد الدقيقة قيد التأكيد)',
    ],
    reviewsTitle: 'آراء الزبائن',
    reviewsPlaceholderBadge: 'نماذج (Placeholders) — تُستبدل بتقييمات حقيقية',
    reviews: [
      {
        name: 'أمين — العاصمة',
        text: 'ريحتني بزاف في لاصال، المغناطيس يشد مليح حتى بالقرعة معمرة.',
      },
      {
        name: 'سارة — وهران',
        text: 'توصيل في يومين وتغليف ممتاز. تهز القرعة والتيليفون وسوارتي.',
      },
      {
        name: 'ياسين — سطيف',
        text: 'عملية بزاف كل يوم، والسعر 3500 دج هايل مقارنة بالراحة تاعها.',
      },
    ],
    faqTitle: 'أسئلة شائعة',
    faqs: [
      {
        q: 'كيفاش نخلّص؟',
        a: 'الدفع نقداً عند الاستلام فقط بعد ما توصلك الطلبية.',
      },
      {
        q: 'شحال يدّي التوصيل؟',
        a: '1–2 أيام للعاصمة وضواحيها، و2–5 أيام لباقي 58 ولاية.',
      },
      {
        q: 'هل المغناطيس يشد القرعة معمرة؟',
        a: 'نعم، يثبت بقوة على الأسطح الحديدية المسطحة في آلات القاعة.',
      },
      {
        q: 'كاين استبدال إذا كان مشكل؟',
        a: 'نعم، استبدال مضمون خلال 7 أيام مع فحص الطلبية عند الاستلام.',
      },
    ],
    finalCtaTitle: 'اطلب حقيبتك الآن',
    finalCtaSub: 'عمّر الاستمارة في 30 ثانية — نعيطولك للتأكيد قبل الإرسال.',
    formTitle: 'استمارة الطلب السريع',
    fullNameLabel: 'الاسم الكامل *',
    fullNamePlaceholder: 'مثال: أمين بن علي',
    phoneLabel: 'رقم الهاتف *',
    phonePlaceholder: '05 / 06 / 07 XX XX XX XX',
    wilayaLabel: 'الولاية *',
    wilayaPlaceholder: 'اختر ولايتك',
    communeLabel: 'البلدية *',
    communePlaceholder: 'اسم البلدية',
    addressLabel: 'العنوان (اختياري للمكتب)',
    addressPlaceholder: 'الحي أو الشارع...',
    deliveryTypeLabel: 'طريقة التوصيل',
    deliveryHome: 'للمنزل',
    deliveryBureau: 'مكتب (Stop Desk)',
    selectWilayaFirst: 'اختر الولاية',
    quantityLabel: 'الكمية',
    notesLabel: 'ملاحظة (اختياري)',
    notesPlaceholder: 'مثلاً: الاتصال بعد 17:00',
    summaryProduct: 'المنتج',
    summaryDelivery: 'التوصيل',
    summaryTotal: 'المجموع',
    consentText: 'أؤكد طلبي وأوافق على الاتصال بي هاتفياً لتأكيد التوصيل (الدفع عند الاستلام).',
    submitBtn: 'تأكيد الطلب — الدفع عند الاستلام',
    submittingBtn: 'جاري الإرسال...',
    stickyBtn: 'اطلب الآن',
    stickySub: 'الدفع عند الاستلام · 58 ولاية',
    validation: {
      name: 'يرجى كتابة الاسم الكامل (حرفين على الأقل).',
      phone: 'يرجى إدخال رقم هاتف جزائري صحيح (05 أو 06 أو 07 من 10 أرقام).',
      wilaya: 'يرجى اختيار الولاية.',
      commune: 'يرجى كتابة اسم البلدية.',
      consent: 'يرجى الموافقة على تأكيد الطلب.',
      genericError: 'تعذّر إرسال الطلب حالياً. تأكد من معلوماتك وحاول مجدداً.',
    },
    success: {
      title: 'تم تسجيل طلبك بنجاح!',
      subtitle: 'شكراً لك يا {name}. رقم طلبك:',
      body: 'سيتصل بك فريقنا قريباً لتأكيد التوصيل. الدفع عند الاستلام فقط.',
      wilayaLabel: 'الولاية / البلدية',
      qtyLabel: 'الكمية',
      totalLabel: 'المبلغ عند الاستلام',
      newOrderBtn: 'طلب جديد',
    },
    footerCopy: '© 2026 Liana — الدفع عند الاستلام · 58 ولاية.',
    footerPolicies: 'توصيل 2–5 أيام · استبدال 7 أيام',
  },
  fr: {
    pageTitle: 'Sac de sport magnétique — 3500 DA | Paiement à la livraison — Liana',
    langSwitch: 'عربي',
    headerCta: 'Commander',
    heroBadge: 'Paiement à la livraison · 58 wilayas',
    heroTitle: 'Sac de sport magnétique',
    heroSub: 'Se fixe solidement aux machines de salle pour garder gourde et téléphone loin du sol.',
    priceNote: 'Livraison 2–5 jours',
    heroCta: 'Commander — 3 500 DA',
    videoSlotPill: 'Emplacement Vidéo / GIF aimant en action',
    realPhotosTag: 'Photos réelles du produit',
    trustItems: {
      cod: 'Paiement à la livraison',
      wilayas: '58 wilayas',
      eta: '2–5 jours',
      returns: 'Échange 7 jours',
    },
    benefitsTitle: 'Pourquoi les sportifs l’adoptent ?',
    benefits: [
      {
        title: 'Aimant puissant',
        desc: 'Tient sur toute machine même avec gourde pleine.',
      },
      {
        title: 'Zéro affaire au sol',
        desc: 'Protégez téléphone et bouteille de la poussière.',
      },
      {
        title: 'Accès en 1 seconde',
        desc: 'Poches dédiées smartphone, écouteurs et clés.',
      },
      {
        title: 'Léger & mixte',
        desc: 'Noir sobre adapté à la salle et au quotidien.',
      },
    ],
    howTitle: 'Comment ça marche ?',
    howSteps: [
      { step: '1', title: 'Rangez vos affaires', desc: 'Gourde, téléphone et clés.' },
      { step: '2', title: 'Fixez sur le métal', desc: 'L’aimant colle instantanément.' },
      { step: '3', title: 'Entraînez-vous libre', desc: 'Tout reste propre à portée.' },
    ],
    featuresTitle: 'Contenance & caractéristiques',
    featuresFlatlayCaption: 'Photo réelle : contient bouteille 1L, smartphone, montre, powerbank, écouteurs et clés',
    featuresList: [
      'Base magnétique intégrée robuste (charge exacte à confirmer)',
      'Porte-gourde ajustable + poche smartphone latérale',
      'Compartiments zippés pour écouteurs, cartes et clés',
      'Sangle épaule réglable + poignée de transport',
      'Textile noir résistant (dimensions exactes à confirmer)',
    ],
    reviewsTitle: 'Avis clients',
    reviewsPlaceholderBadge: 'Exemples (Placeholders) — à remplacer par vos vrais avis',
    reviews: [
      {
        name: 'Amine — Alger',
        text: 'Super pratique à la salle, l’aimant tient très bien même bouteille pleine.',
      },
      {
        name: 'Sara — Oran',
        text: 'Livré en 48h. Parfait pour la gourde, le téléphone et les clés de voiture.',
      },
      {
        name: 'Yacine — Sétif',
        text: 'Je l’utilise tous les jours, excellent rapport qualité-prix à 3500 DA.',
      },
    ],
    faqTitle: 'Questions fréquentes',
    faqs: [
      {
        q: 'Comment se fait le paiement ?',
        a: 'Uniquement en espèces à la livraison après réception du colis.',
      },
      {
        q: 'Quels sont les délais de livraison ?',
        a: '1–2 jours sur Alger et environs, 2–5 jours vers les 58 wilayas.',
      },
      {
        q: 'L’aimant supporte-t-il une gourde pleine ?',
        a: 'Oui, sur les montants métalliques plats des machines de musculation.',
      },
      {
        q: 'Quelle est la politique de retour ?',
        a: 'Échange garanti sous 7 jours avec vérification possible à la réception.',
      },
    ],
    finalCtaTitle: 'Commandez maintenant',
    finalCtaSub: 'Remplissez en 30 secondes — appel de confirmation avant expédition.',
    formTitle: 'Commande rapide',
    fullNameLabel: 'Nom complet *',
    fullNamePlaceholder: 'Ex : Amine Benali',
    phoneLabel: 'Téléphone *',
    phonePlaceholder: '05 / 06 / 07 XX XX XX XX',
    wilayaLabel: 'Wilaya *',
    wilayaPlaceholder: 'Choisir votre wilaya',
    communeLabel: 'Commune *',
    communePlaceholder: 'Votre commune',
    addressLabel: 'Adresse (optionnel Stop Desk)',
    addressPlaceholder: 'Cité, rue...',
    deliveryTypeLabel: 'Livraison',
    deliveryHome: 'À domicile',
    deliveryBureau: 'Bureau (Stop Desk)',
    selectWilayaFirst: 'Choisir wilaya',
    quantityLabel: 'Quantité',
    notesLabel: 'Note (optionnel)',
    notesPlaceholder: 'Ex : Appeler après 17h',
    summaryProduct: 'Produit',
    summaryDelivery: 'Livraison',
    summaryTotal: 'Total',
    consentText: 'Je confirme ma commande et accepte l’appel de confirmation (Paiement à la livraison).',
    submitBtn: 'Confirmer — Paiement à la livraison',
    submittingBtn: 'Envoi...',
    stickyBtn: 'Commander',
    stickySub: 'COD · 58 wilayas',
    validation: {
      name: 'Veuillez saisir votre nom complet (min. 2 caractères).',
      phone: 'Numéro algérien invalide (05, 06 ou 07 à 10 chiffres).',
      wilaya: 'Veuillez sélectionner votre wilaya.',
      commune: 'Veuillez indiquer votre commune.',
      consent: 'Veuillez cocher la confirmation de commande.',
      genericError: 'Une erreur est survenue. Vérifiez vos informations et réessayez.',
    },
    success: {
      title: 'Commande confirmée !',
      subtitle: 'Merci {name}. Numéro :',
      body: 'Notre équipe vous appelle très vite pour confirmer. Paiement à la réception.',
      wilayaLabel: 'Wilaya / Commune',
      qtyLabel: 'Quantité',
      totalLabel: 'Total à la livraison',
      newOrderBtn: 'Nouvelle commande',
    },
    footerCopy: '© 2026 Liana — Paiement à la livraison · 58 wilayas.',
    footerPolicies: 'Livraison 2–5 jours · Échange 7 jours',
  },
} as const;
