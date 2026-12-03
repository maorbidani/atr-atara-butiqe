import {
  BuilderComponent,
  CartItem,
  Category,
  CategoryId,
  OrderStatus,
  ReadyPackage,
  ShippingOption,
  StoreState,
} from '../types/store';
import {
  INITIAL_BUILDER_COMPONENTS,
  INITIAL_PACKAGES,
  INITIAL_SHIPPING_OPTIONS,
} from '../data/initialStoreData';
import { AppLanguage } from '../utils/validators';

const SEED_PACKAGE_MAP = new Map<string, ReadyPackage>(
  INITIAL_PACKAGES.map((p) => [p.id, p])
);
const SEED_COMPONENT_MAP = new Map<string, BuilderComponent>(
  INITIAL_BUILDER_COMPONENTS.map((c) => [c.id, c])
);
const SEED_SHIPPING_MAP = new Map<string, ShippingOption>(
  INITIAL_SHIPPING_OPTIONS.map((s) => [s.id, s])
);

export const CATEGORY_EN: Record<CategoryId, { name: string; subtitle: string }> = {
  anniversary: { name: 'Anniversaries & Love', subtitle: 'Romantic luxury crafted with care' },
  birthday: { name: 'Birthdays', subtitle: 'Joyful moments in unforgettable design' },
  newborn: { name: 'New Mom & Baby', subtitle: 'Soft pampering for mother and newborn' },
  brit: { name: 'Brit / Brita', subtitle: 'Festive & heartwarming welcome gifts' },
  barmitzvah: { name: 'Bar / Bat Mitzvah', subtitle: 'Mature and stylish celebration boxes' },
  wedding: { name: 'Weddings', subtitle: 'Haute gift boxes for the happy couple' },
};

export const STATUS_LABELS_BI: Record<OrderStatus, { he: string; en: string }> = {
  new: { he: 'הזמנה חדשה', en: 'New Order' },
  preparing: { he: 'בהכנה', en: 'Preparing' },
  ready_or_shipped: {
    he: 'מוכן לאיסוף / יצא למשלוח',
    en: 'Ready / Out for Delivery',
  },
  completed: { he: 'הושלם', en: 'Completed' },
};

export function getLocalizedCategory(
  category: Category,
  lang: AppLanguage
): { name: string; subtitle: string } {
  if (lang === 'he') {
    return { name: category.name, subtitle: category.subtitle };
  }
  return {
    name: category.name_en?.trim() || CATEGORY_EN[category.id]?.name || category.name,
    subtitle:
      category.subtitle_en?.trim() || CATEGORY_EN[category.id]?.subtitle || category.subtitle,
  };
}

export function getLocalizedPackage(
  pkg: ReadyPackage,
  lang: AppLanguage
): { name: string; description: string } {
  if (lang === 'he') {
    return { name: pkg.name, description: pkg.description };
  }
  const seed = SEED_PACKAGE_MAP.get(pkg.id);
  const nameEn =
    pkg.name_en?.trim() ||
    (seed && pkg.name === seed.name ? seed.name_en : undefined);
  const descEn =
    pkg.description_en?.trim() ||
    (seed && pkg.description === seed.description ? seed.description_en : undefined);

  return {
    name: nameEn || pkg.name,
    description: descEn || pkg.description,
  };
}

export function getLocalizedComponentName(
  comp: Pick<BuilderComponent, 'id' | 'name' | 'name_en'>,
  lang: AppLanguage
): string {
  if (lang === 'he') return comp.name;
  const seed = SEED_COMPONENT_MAP.get(comp.id);
  return (
    comp.name_en?.trim() ||
    (seed && comp.name === seed.name ? seed.name_en : undefined) ||
    comp.name
  );
}

export function translateShippingName(name: string, lang: AppLanguage): string {
  if (lang === 'he') return name;
  if (name.includes('איסוף')) return 'Self Pickup from Boutique';
  if (name.includes('מהיר') || name.includes('אקספרס')) return 'VIP Express Same-Day / Next-Day Courier';
  if (name.includes('רגיל') || name.includes('סטנדרטי') || name.includes('שליח')) {
    return 'Standard Doorstep Courier';
  }
  return name;
}

export function translateShippingDays(text: string | undefined, lang: AppLanguage): string {
  if (!text) return '';
  if (lang === 'he') return text;
  if (text.includes('תיאום')) return 'Pickup by prior coordination within 1 business day';
  if (text.includes('3')) return 'Delivery within 3 business days';
  if (text.includes('24')) return 'Fast delivery within 24 business hours';
  return text;
}

export function getLocalizedShipping(
  opt: ShippingOption,
  lang: AppLanguage
): { name: string; deliveryDaysText: string } {
  if (lang === 'he') {
    return { name: opt.name, deliveryDaysText: opt.deliveryDaysText };
  }
  const seed = SEED_SHIPPING_MAP.get(opt.id);
  return {
    name:
      opt.name_en?.trim() ||
      (seed && opt.name === seed.name ? seed.name_en : undefined) ||
      translateShippingName(opt.name, lang),
    deliveryDaysText:
      opt.deliveryDaysText_en?.trim() ||
      (seed && opt.deliveryDaysText === seed.deliveryDaysText
        ? seed.deliveryDaysText_en
        : undefined) ||
      translateShippingDays(opt.deliveryDaysText, lang),
  };
}

export function getLocalizedCartItemDisplay(
  item: CartItem,
  store: StoreState,
  lang: AppLanguage
): {
  title: string;
  boxName: string;
  balloonName: string;
  addons: { id: string; name: string; price: number }[];
} {
  if (lang === 'he') {
    return {
      title: item.title,
      boxName: item.customDetails?.boxName || '',
      balloonName: item.customDetails?.balloonName || '',
      addons: item.customDetails?.addons || [],
    };
  }

  // Ready package localization
  if (item.kind !== 'custom' && !item.customDetails) {
    const storePkg = item.readyPackageId
      ? store.packages.find((p) => p.id === item.readyPackageId)
      : store.packages.find((p) => p.name === item.title);
    const seedPkg = item.readyPackageId ? SEED_PACKAGE_MAP.get(item.readyPackageId) : undefined;
    const resolvedTitle =
      item.title_en?.trim() ||
      (storePkg ? getLocalizedPackage(storePkg, 'en').name : undefined) ||
      seedPkg?.name_en ||
      item.title;

    return {
      title: resolvedTitle,
      boxName: '',
      balloonName: '',
      addons: [],
    };
  }

  const d = item.customDetails;
  const storeBox = d?.boxId
    ? store.builderComponents.find((c) => c.id === d.boxId)
    : store.builderComponents.find((c) => c.name === d?.boxName);
  const seedBox = d?.boxId ? SEED_COMPONENT_MAP.get(d.boxId) : undefined;
  const resolvedBoxName =
    d?.boxName_en?.trim() ||
    (storeBox ? getLocalizedComponentName(storeBox, 'en') : undefined) ||
    seedBox?.name_en ||
    d?.boxName ||
    '';

  const storeBalloon = d?.balloonId
    ? store.builderComponents.find((c) => c.id === d.balloonId)
    : store.builderComponents.find((c) => c.name === d?.balloonName);
  const seedBalloon = d?.balloonId ? SEED_COMPONENT_MAP.get(d.balloonId) : undefined;
  const resolvedBalloonName =
    d?.balloonName_en?.trim() ||
    (storeBalloon ? getLocalizedComponentName(storeBalloon, 'en') : undefined) ||
    seedBalloon?.name_en ||
    (d?.balloonName === 'ללא בלון' ? 'No Balloon' : d?.balloonName) ||
    '';

  const resolvedAddons = (d?.addons || []).map((a) => {
    const storeAddon = store.builderComponents.find((c) => c.id === a.id || c.name === a.name);
    const seedAddon = SEED_COMPONENT_MAP.get(a.id);
    const resolvedAddonName =
      a.name_en?.trim() ||
      (storeAddon ? getLocalizedComponentName(storeAddon, 'en') : undefined) ||
      seedAddon?.name_en ||
      a.name;
    return {
      id: a.id,
      name: resolvedAddonName,
      price: a.price,
    };
  });

  const resolvedTitle =
    item.title_en?.trim() ||
    (resolvedBoxName ? `Custom Box · ${resolvedBoxName}` : 'Custom Designed Box');

  return {
    title: resolvedTitle,
    boxName: resolvedBoxName,
    balloonName: resolvedBalloonName,
    addons: resolvedAddons,
  };
}

export const UI_TEXT = {
  he: {
    brandSubtitle: 'אטלייה מתנות יוקרה',
    defaultTagline: 'מארזים שמרגשים באמת',
    navCatalog: 'קטלוג מארזים',
    navBuilder: 'הרכבה אישית',
    navCart: 'סל קניות',
    navLogin: 'התחברות',
    navAccount: 'אזור אישי',
    navMobileCatalog: 'קטלוג',
    navMobileBuilder: 'הרכבה',
    navMobileCart: 'סל',
    navMobileLogin: 'התחברות',
    navMobileAccount: 'אזור אישי',
    toggleThemeToDark: 'מעבר למצב לילה יוקרתי',
    toggleThemeToLight: 'מעבר למצב יום בהיר',
    langSwitchLabel: 'EN',
    langSwitchAria: 'Switch language to English',
    heroDesc:
      'מארזי מתנה בעבודת יד מוקפדת, המשלבים קופסאות קטיפה ושמנת, בלונים עם כיתוב אישי, שוקולדים מובחרים ופרחים טריים לכל רגע מרגש בחיים.',
    heroPrimaryCta: 'להרכבת מארז אישי',
    heroSecondaryCta: 'לצפייה בקולקציה המוכנה',
    addedBannerAdded: 'נוסף לסל',
    addedBannerWaitingPrefix: 'יש לך',
    addedBannerWaitingSuffix: 'פריטים שממתינים בסל הקניות',
    totalItemsInCart: 'סה״כ בסל:',
    itemsUnit: 'פריטים',
    goToCartBtn: 'מעבר לסל הקניות',
    categoriesHeading: 'בחרו אירוע מהלב',
    categoriesSubheading: 'לחצו על קטגוריה לצפייה במארזים המעוצבים שלנו',
    allCategoriesBtn: 'כל הקטגוריות',
    allCollectionTitle: 'כל קולקציית המארזים',
    availableSuffix: 'מארזים זמינים לבחירה',
    packagesSuffix: 'מארזים',
    searchPlaceholder: 'חיפוש מארז לפי שם או תכולה...',
    budgetAll: 'כל תקציב',
    budgetUnder300: 'עד 300 ₪',
    budget300To450: '300–450 ₪',
    budgetOver450: 'מעל 450 ₪',
    sortLabel: 'מיון:',
    sortDefault: 'מומלצי הבוטיק',
    sortPriceAsc: 'מחיר: מהנמוך לגבוה',
    sortPriceDesc: 'מחיר: מהגבוה לנמוך',
    noPackagesTitle: 'לא נמצאו מארזים התואמים לסינון שבחרתם',
    noPackagesSubtitle: 'אפשר לאפס את הסינון או לעבור להרכבה אישית מאפס',
    resetFilterBtn: 'איפוס סינון',
    outOfStock: 'אזל מהמלאי',
    outOfStockShort: 'אזל',
    inCartShort: 'בסל',
    addToCartBtn: 'הוסף לסל',
    toCartShort: 'לסל',
    addToCartFull: 'הוספה לסל הקניות',
    addAnotherFull: 'נוסף! הוסף יחידה נוספת',
    footerRights: 'כל הזכויות שמורות',
    whatsappTooltip: 'התייעצות בוואטסאפ עם עטרה',
    builderTitle: 'הרכבת מארז אישי בתצוגה חיה',
    builderSubtitle:
      'בחרו קופסה, בלון עם הקדשה חיה ותכולת יוקרה — כל הפריטים משתלבים בתוך המארז בזמן אמת',
    builderPriceBadge: 'מחיר המארז',
    builderGreetingAttached: 'כרטיס ברכה מצורף',
    builderAddonsSummary: 'תוספות בתוך המארז',
    builderStep1: 'שלב 1 · בחירת קופסת הבסיס',
    builderStep1Desc: 'קופסאות קשיחות ויוקרתיות עם סרט סאטן',
    builderStep2: 'שלב 2 · בחירת בלון וכיתוב אישי',
    builderStep2Desc: 'הקלידו שם או הקדשה והיא תופיע מיד על הבלון בתצוגה',
    builderBalloonLabel: 'כיתוב אישי על הבלון (מופיע בתצוגה בזמן אמת)',
    builderBalloonPlaceholder: 'לדוגמה: מזל טוב נועה! / אוהב אותך לנצח',
    builderQuickIdeas: 'רעיונות מהירים:',
    builderStep3: 'שלב 3 · בחירת תכולת המארז',
    builderStep3Desc: 'ניתן לבחור כמה פריטים שתרצו — כל פריט משתלב בתוך הקופסה',
    builderStep4: 'שלב 4 · כרטיס ברכה אישית',
    builderStep4Desc: 'הברכה תודפס על כרטיס פנינה יוקרתי עם חותמת זהב (ללא עלות נוספת)',
    builderGreetingPlaceholder: 'כתבו כאן את ההקדשה האישית שלכם למקבל/ת המתנה...',
    builderTotalLabel: 'סה״כ למארז האישי שלכם',
    builderAddedSuccess: 'המארז נוסף בהצלחה לסל הקניות',
    builderAddCustomBtn: 'הוסף מארז אישי לסל',
    builderAddAnotherBtn: 'הוסף מארז נוסף לסל',
    cartTitle: 'סל קניות והזמנה',
    cartSubtitle: 'בדקו את פירוט הרכיבים והמשיכו לתשלום מאובטח',
    cartEmptyTitle: 'סל הקניות שלכם ריק כרגע',
    cartEmptySubtitle: 'בחרו מארז מרגש מהקטלוג או הרכיבו מארז בעיצוב אישי עם בלון וכיתוב',
    cartBackCatalog: 'חזרה לקטלוג',
    continueShopping: 'המשך קנייה',
    cartItemsHeading: 'הפריטים בסל',
    proceedToCheckoutBtn: 'המשך לתשלום',
    backToCartReviewBtn: 'חזרה לסקירת הסל',
    authRequiredForCheckoutNote:
      'בעת לחיצה על המשך לתשלום תתבקשו להתחבר עם שם משתמש וקוד אימות למייל (סל הקניות נשמר במלואו)',
    shippingHeading: 'בחירת אופן קבלה ומשלוח',
    urgentTitle: 'צריכים את המתנה דחוף להיום? לחצו כאן לבדיקת זמינות מיידית מולנו בוואטסאפ',
    urgentBtn: 'זמינות מיידית בוואטסאפ',
    checkoutFormHeading: 'פרטי הזמנה ותשלום',
    ordererNameLabel: 'שם המזמין/ה',
    ordererPhoneLabel: 'טלפון המזמין/ה',
    recipientNameLabel: 'שם מקבל/ת המתנה',
    recipientPhoneLabel: 'טלפון מקבל/ת המתנה',
    optionalPlaceholder: 'אופציונלי',
    addressLabel: 'כתובת מלאה למשלוח (עיר, רחוב, מספר בית ודירה)',
    addressPlaceholderPickup: 'אופציונלי (איסוף עצמי מהבוטיק)',
    addressPlaceholderDelivery: 'חובה בעת בחירת משלוח: עיר, רחוב, מספר בית',
    postalCodeLabel: 'מיקוד',
    postalCodePlaceholder: 'לדוגמה: 6100001 (7 ספרות, אופציונלי)',
    buildingDetailsLabel: 'קומה, דירה וקוד כניסה לבניין',
    buildingDetailsPlaceholder: 'לדוגמה: קומה 3, דירה 12, קוד 1234# (אופציונלי)',
    notesLabel: 'הערות כלליות להזמנה',
    notesPlaceholder: 'הנחיות מיוחדות לשליח או בקשות עיצוב נוספות...',
    paymentMethodLabel: 'אמצעי תשלום מאובטח',
    paymentCard: 'כרטיס אשראי',
    paymentBit: 'Bit / פייבוקס',
    subtotalLabel: 'סכום המארזים:',
    totalLabel: 'סה״כ לתשלום:',
    freeLabel: 'ללא עלות',
    submitOrderBtn: 'אישור הזמנה ותשלום מאובטח',
    submittingOrderBtn: 'שומר את ההזמנה...',
    fixValidationError: 'אנא תקנו את השדות המסומנים באדום לפני השליחה',
    confirmedTitle: 'תודה רבה! ההזמנה נקלטה בהצלחה',
    confirmedOrderNum: 'מספר הזמנה:',
    confirmedWhatsappBtn: 'שליחת סיכום ההזמנה ישירות לוואטסאפ העסק',
    confirmedTrackBtn: 'צפייה ומעקב באזור האישי',
    confirmedBackHomeBtn: 'חזרה לדף הבית',
    authModalTitle: 'התחברות לאזור האישי ולתשלום',
    authModalSubtitle: 'התחברות מאובטחת באמצעות שם משתמש ייחודי וקוד אימות במייל',
    authUsernameLabel: 'שם משתמש',
    authUsernamePlaceholder: 'לדוגמה: atara2026 (אותיות ומספרים בלבד, מינ׳ 3 תווים)',
    authForgotUsernameLink: 'שכחת שם משתמש?',
    authEmailLabel: 'כתובת אימייל',
    authPhoneLabel: 'טלפון נייד (חובה בהרשמה חדשה)',
    authPhoneHintReturning: 'משתמש קיים? הטלפון יישלף אוטומטית אם יישאר ריק',
    authSendCodeBtn: 'שלח קוד למייל',
    authSendingCodeBtn: 'בודק פרטים ושולח קוד למייל...',
    authCodeSentBanner: 'קוד אימות נשלח לכתובת המייל שלך',
    authCodeInputLabel: 'הזינו קוד אימות בן 6 ספרות מהמייל',
    authVerifyBtn: 'אמת והתחבר',
    authVerifyingBtn: 'מאמת קוד ומתחבר...',
    authResendBtn: 'שלח קוד מחדש',
    authResendCountdownPrefix: 'ניתן לשלוח קוד מחדש בעוד',
    authResendCountdownSuffix: 'שנ׳',
    authWrongCode: 'קוד האימות שגוי או שפג תוקפו. בדקו את המייל ונסו שוב.',
    authUsernameTakenError:
      'שם משתמש זה כבר תפוס על ידי משתמש אחר, אנא בחר שם משתמש שונה',
    authEmailRegisteredErrorPrefix: 'כתובת מייל זו כבר רשומה תחת שם משתמש אחר.',
    authEmailRegisteredRecoverAction: 'שכחת את שם המשתמש? לחץ לשחזור',
    authForgotTitle: 'שחזור שם משתמש',
    authForgotSubtitle: 'הזינו את כתובת האימייל שאיתה נרשמתם ונשלח אליכם את שם המשתמש במייל',
    authForgotSubmitBtn: 'שלח לי את שם המשתמש',
    authForgotSubmittingBtn: 'בודק במערכת ושולח מייל...',
    authForgotNotFoundError: 'כתובת מייל זו אינה רשומה במערכת',
    authForgotSentSuccess: 'שם המשתמש נשלח לכתובת המייל שלך',
    authForgotBackBtn: 'חזרה להתחברות',
    authSecurityNote:
      'מטעמי אבטחה, ההתחברות נשמרת לסשן הפתוח בלבד ומתנתקת אוטומטית בסגירת הדפדפן. סל הקניות נשמר בנפרד.',
    personalTitle: 'האזור האישי שלי',
    personalSubtitle: 'מעקב בזמן אמת אחר ההזמנות שלך בעטרה בוטיק',
    personalLogoutBtn: 'התנתקות מהחשבון',
    personalNotLoggedTitle: 'התחברו לצפייה בהזמנות שלכם',
    personalNotLoggedDesc:
      'התחברו עם שם המשתמש וכתובת האימייל לקבלת קוד אימות למייל ומעקב בזמן אמת',
    personalLoginCta: 'התחברות עם קוד במייל',
    personalOrdersHeading: 'ההזמנות שלי',
    personalRefreshBtn: 'רענן סטטוס',
    personalNoOrdersTitle: 'עדיין לא נמצאו הזמנות עבור חשבון זה',
    personalNoOrdersDesc: 'הזמנות שיבוצעו עם מספר הטלפון או האימייל שלך יופיעו כאן מיד עם פס מעקב חי',
    personalShopNow: 'לצפייה בקטלוג המארזים',
    trackerCurrentStage: 'סטטוס נוכחי:',
    personalTabActive: 'הזמנות פעילות',
    personalTabCompleted: 'הזמנות שהושלמו (ארכיון)',
    personalActiveEmptyTitle: 'אין הזמנות פעילות כרגע',
    personalActiveEmptyDesc: 'כל ההזמנות הקודמות הושלמו ונמצאות בלשונית "הזמנות שהושלמו".',
    personalCompletedEmptyTitle: 'עדיין אין הזמנות בארכיון ההושלמו',
    personalCompletedEmptyDesc: 'ברגע שתאשרו קבלת משלוח בקישור ה-SMS, ההזמנה תעבור לכאן אוטומטית.',
    personalViewCompletedBtn: 'מעבר להזמנות שהושלמו',
    personalSmsTitle: 'הודעת SMS שהתקבלה לנייד שלך',
    personalSmsBodyPrefix: 'עטרה בוטיק: הזמנה',
    personalSmsBodySuffix: 'מוכנה לאיסוף / יצאה למשלוח! קיבלתם את המארז? לחצו על הקישור לאישור מסירה והשלמת ההזמנה:',
    personalSmsClickHint: 'לחצו על הקישור ב-SMS לאישור קבלת המשלוח',
    personalSmsWaitStage4: 'יעבור ל״הושלם״ אוטומטית עם אישור קבלת המשלוח בקישור ה-SMS',
    personalCompletedBadge: 'נמסר ואושר ע״י הלקוח',
    personalConfirmedAtLabel: 'אושרה מסירה בתאריך:',
    personalMovedToCompletedBanner: 'אישור קבלת המשלוח נקלט! ההזמנה עברה לסטטוס "הושלם" והועברה לכאן לארכיון ההזמנות שהושלמו.',
    smsModalTitle: 'אישור קבלת משלוח',
    smsModalSubtitle: 'תודה שבחרתם בעטרה בוטיק! אנא אשרו שהמארז הגיע אליכם בשלמותו.',
    smsModalOrderLabel: 'מספר הזמנה:',
    smsModalRecipientLabel: 'עבור:',
    smsModalConfirmBtn: 'אני מאשר/ת שקיבלתי את המשלוח',
    smsModalConfirmingBtn: 'מעדכן סטטוס להושלם...',
    smsModalAlreadyDoneTitle: 'ההזמנה כבר סומנה כהושלמה',
    smsModalAlreadyDoneDesc: 'הזמנה זו אושרה והועברה לארכיון ההזמנות שהושלמו באזור האישי.',
    smsModalGoAccountBtn: 'צפייה באזור האישי (הזמנות שהושלמו)',
    smsModalNotFoundTitle: 'לא נמצאה הזמנה תואמת לקישור זה',
    smsModalNotFoundDesc: 'ייתכן שנתוני ההזמנות עדיין נטענים מהענן, או שהקישור שגוי.',
    smsModalCloseBtn: 'סגירה',
    lettersOnlyHintHe: 'אותיות בעברית בלבד',
    lettersOnlyHintEn: 'English letters only',
  },
  en: {
    brandSubtitle: 'Luxury Gift Atelier',
    defaultTagline: 'Gifts That Truly Move the Heart',
    navCatalog: 'Catalog',
    navBuilder: 'Custom Builder',
    navCart: 'Shopping Bag',
    navLogin: 'Sign In',
    navAccount: 'Personal Area',
    navMobileCatalog: 'Catalog',
    navMobileBuilder: 'Builder',
    navMobileCart: 'Bag',
    navMobileLogin: 'Sign In',
    navMobileAccount: 'Account',
    toggleThemeToDark: 'Switch to Luxury Night Mode',
    toggleThemeToLight: 'Switch to Daylight Mode',
    langSwitchLabel: 'עב',
    langSwitchAria: 'החלף שפה לעברית',
    heroDesc:
      'Handcrafted luxury gift boxes combining velvet & cream keepsake boxes, personalized calligraphic balloons, artisan chocolates, and fresh blooms for every cherished occasion.',
    heroPrimaryCta: 'Design a Custom Box',
    heroSecondaryCta: 'Explore Ready Collection',
    addedBannerAdded: 'added to bag',
    addedBannerWaitingPrefix: 'You have',
    addedBannerWaitingSuffix: 'items waiting in your bag',
    totalItemsInCart: 'Bag total:',
    itemsUnit: 'items',
    goToCartBtn: 'Go to Shopping Bag',
    categoriesHeading: 'Curated by Occasion',
    categoriesSubheading: 'Select a celebration category to browse our signature collections',
    allCategoriesBtn: 'All Categories',
    allCollectionTitle: 'Full Gift Collection',
    availableSuffix: 'boxes available',
    packagesSuffix: 'boxes',
    searchPlaceholder: 'Search gift boxes by name or contents...',
    budgetAll: 'Any Budget',
    budgetUnder300: 'Up to ₪300',
    budget300To450: '₪300–₪450',
    budgetOver450: 'Over ₪450',
    sortLabel: 'Sort:',
    sortDefault: 'Boutique Picks',
    sortPriceAsc: 'Price: Low to High',
    sortPriceDesc: 'Price: High to Low',
    noPackagesTitle: 'No gift boxes match your selected filters',
    noPackagesSubtitle: 'Reset filters or design your own personalized gift box',
    resetFilterBtn: 'Reset Filters',
    outOfStock: 'Out of Stock',
    outOfStockShort: 'Sold Out',
    inCartShort: 'In Bag',
    addToCartBtn: 'Add to Bag',
    toCartShort: 'Bag',
    addToCartFull: 'Add to Shopping Bag',
    addAnotherFull: 'Added! Add Another Box',
    footerRights: 'All rights reserved',
    whatsappTooltip: 'Consult with Atara Boutique on WhatsApp',
    builderTitle: 'Live Custom Gift Box Atelier',
    builderSubtitle:
      'Select your keepsake box, bespoke balloon inscription, and luxury treats — previewed live inside the open box',
    builderPriceBadge: 'Box Total',
    builderGreetingAttached: 'Greeting Card Included',
    builderAddonsSummary: 'items inside box',
    builderStep1: 'Step 1 · Select Keepsake Box',
    builderStep1Desc: 'Rigid luxury gift boxes finished with satin ribbon',
    builderStep2: 'Step 2 · Choose Balloon & Custom Text',
    builderStep2Desc: 'Type a name or dedication to preview it live on the balloon',
    builderBalloonLabel: 'Custom Balloon Inscription (Live Preview)',
    builderBalloonPlaceholder: 'e.g. Happy Birthday Noa! / Forever Yours',
    builderQuickIdeas: 'Quick Ideas:',
    builderStep3: 'Step 3 · Select Box Contents',
    builderStep3Desc: 'Pick as many treats as you wish — arranged inside the box',
    builderStep4: 'Step 4 · Personal Greeting Card',
    builderStep4Desc: 'Printed on luxury pearl cardstock with gold seal (complimentary)',
    builderGreetingPlaceholder: 'Write your heartfelt message for the gift recipient...',
    builderTotalLabel: 'Your Custom Gift Box Total',
    builderAddedSuccess: 'Custom box added to your bag',
    builderAddCustomBtn: 'Add Custom Box to Bag',
    builderAddAnotherBtn: 'Add Another Custom Box',
    cartTitle: 'Shopping Bag & Checkout',
    cartSubtitle: 'Review your gift selection and proceed to secure checkout',
    cartEmptyTitle: 'Your shopping bag is currently empty',
    cartEmptySubtitle: 'Browse our ready-made collection or design a personalized gift box',
    cartBackCatalog: 'Back to Catalog',
    continueShopping: 'Continue Shopping',
    cartItemsHeading: 'Items in Your Bag',
    proceedToCheckoutBtn: 'Proceed to Checkout',
    backToCartReviewBtn: 'Back to Bag Summary',
    authRequiredForCheckoutNote:
      'Clicking Proceed to Checkout prompts a quick username + Email OTP sign-in (your bag items remain safely saved).',
    shippingHeading: 'Delivery & Pickup Method',
    urgentTitle: 'Need a gift urgently today? Tap here to verify same-day availability via WhatsApp',
    urgentBtn: 'Check Urgent Availability',
    checkoutFormHeading: 'Order & Payment Details',
    ordererNameLabel: 'Your Full Name',
    ordererPhoneLabel: 'Your Phone Number',
    recipientNameLabel: "Recipient's Name",
    recipientPhoneLabel: "Recipient's Phone",
    optionalPlaceholder: 'Optional',
    addressLabel: 'Full Delivery Address (City, Street, House & Apt)',
    addressPlaceholderPickup: 'Optional (Boutique self pickup)',
    addressPlaceholderDelivery: 'Required for delivery: City, Street, House No.',
    postalCodeLabel: 'Postal Code',
    postalCodePlaceholder: 'e.g. 6100001 (digits only, optional)',
    buildingDetailsLabel: 'Floor, Apartment & Door Entry Code',
    buildingDetailsPlaceholder: 'e.g. Floor 3, Apt 12, Code 1234# (Optional)',
    notesLabel: 'General Order Notes',
    notesPlaceholder: 'Special courier instructions or design requests...',
    paymentMethodLabel: 'Secure Payment Method',
    paymentCard: 'Credit Card',
    paymentBit: 'Bit / PayBox',
    subtotalLabel: 'Gift Boxes Subtotal:',
    totalLabel: 'Grand Total:',
    freeLabel: 'Complimentary',
    submitOrderBtn: 'Confirm Order & Secure Checkout',
    submittingOrderBtn: 'Saving your order...',
    fixValidationError: 'Please fix the highlighted validation errors before submitting',
    confirmedTitle: 'Thank You! Your Order Has Been Received',
    confirmedOrderNum: 'Order Number:',
    confirmedWhatsappBtn: 'Send Order Summary via Business WhatsApp',
    confirmedTrackBtn: 'Track Order in Personal Area',
    confirmedBackHomeBtn: 'Back to Storefront',
    authModalTitle: 'Sign In to Personal Area & Checkout',
    authModalSubtitle: 'Secure sign-in with your unique username and a 6-digit email verification code',
    authUsernameLabel: 'Username',
    authUsernamePlaceholder: 'e.g. atara2026 (letters & numbers only, min 3 chars)',
    authForgotUsernameLink: 'Forgot username?',
    authEmailLabel: 'Email Address',
    authPhoneLabel: 'Mobile Phone (Required for new registration)',
    authPhoneHintReturning: 'Returning customer? Phone fills automatically if left blank',
    authSendCodeBtn: 'Send Code to Email',
    authSendingCodeBtn: 'Checking account & sending code...',
    authCodeSentBanner: 'A verification code has been sent to your email address',
    authCodeInputLabel: 'Enter 6-digit verification code from your email',
    authVerifyBtn: 'Verify & Sign In',
    authVerifyingBtn: 'Verifying code & signing in...',
    authResendBtn: 'Resend Code',
    authResendCountdownPrefix: 'Resend available in',
    authResendCountdownSuffix: 's',
    authWrongCode: 'Invalid or expired verification code. Please check your email and try again.',
    authUsernameTakenError:
      'This username is already taken by another user, please choose a different username',
    authEmailRegisteredErrorPrefix: 'This email is already registered under another username.',
    authEmailRegisteredRecoverAction: 'Forgot your username? Click to recover',
    authForgotTitle: 'Recover Username',
    authForgotSubtitle: 'Enter the email address linked to your account and we will send your username by email',
    authForgotSubmitBtn: 'Send My Username',
    authForgotSubmittingBtn: 'Looking up account & sending email...',
    authForgotNotFoundError: 'This email address is not registered in the system',
    authForgotSentSuccess: 'Your username has been sent to your email address',
    authForgotBackBtn: 'Back to Sign In',
    authSecurityNote:
      'For your security, sign-in stays active in sessionStorage only and logs out automatically when closing the browser. Your shopping bag remains saved.',
    personalTitle: 'My Personal Area',
    personalSubtitle: 'Real-time status tracking for your Atara Boutique orders',
    personalLogoutBtn: 'Sign Out',
    personalNotLoggedTitle: 'Sign In to View & Track Your Orders',
    personalNotLoggedDesc:
      'Sign in with your unique username and email OTP to track order progress in real time',
    personalLoginCta: 'Sign In with Email Code',
    personalOrdersHeading: 'My Orders',
    personalRefreshBtn: 'Refresh Status',
    personalNoOrdersTitle: 'No orders found for this account yet',
    personalNoOrdersDesc:
      'Orders placed using your mobile number or email will appear here immediately with a live tracker',
    personalShopNow: 'Browse Gift Catalog',
    trackerCurrentStage: 'Current Stage:',
    personalTabActive: 'Active Orders',
    personalTabCompleted: 'Completed History',
    personalActiveEmptyTitle: 'No active orders right now',
    personalActiveEmptyDesc: 'Your fulfilled orders are archived safely in the Completed History tab.',
    personalCompletedEmptyTitle: 'No completed orders yet',
    personalCompletedEmptyDesc: 'Once you confirm delivery via the SMS link, your order automatically moves here.',
    personalViewCompletedBtn: 'View Completed History',
    personalSmsTitle: 'SMS Message Received on Your Mobile',
    personalSmsBodyPrefix: 'Atara Boutique: Order',
    personalSmsBodySuffix: 'is ready / out for delivery! Received your gift box? Tap the link below to confirm delivery:',
    personalSmsClickHint: 'Tap the SMS confirmation link to mark as Completed',
    personalSmsWaitStage4: 'Automatically completes once you confirm delivery via the SMS link',
    personalCompletedBadge: 'Delivered & Confirmed',
    personalConfirmedAtLabel: 'Delivery confirmed on:',
    personalMovedToCompletedBanner: 'Delivery confirmation saved! Your order moved to "Completed" and is now in Completed History.',
    smsModalTitle: 'Confirm Delivery Receipt',
    smsModalSubtitle: 'Thank you for choosing Atara Boutique! Please confirm your gift box arrived safely.',
    smsModalOrderLabel: 'Order Number:',
    smsModalRecipientLabel: 'For:',
    smsModalConfirmBtn: 'I Confirm Delivery Received',
    smsModalConfirmingBtn: 'Completing order...',
    smsModalAlreadyDoneTitle: 'This Order Is Already Completed',
    smsModalAlreadyDoneDesc: 'This delivery was already confirmed and archived in your Personal Area.',
    smsModalGoAccountBtn: 'View in Personal Area Archive',
    smsModalNotFoundTitle: 'Matching Order Not Found',
    smsModalNotFoundDesc: 'Cloud orders may still be syncing, or this SMS confirmation link is invalid.',
    smsModalCloseBtn: 'Close',
    lettersOnlyHintHe: 'Hebrew letters only',
    lettersOnlyHintEn: 'English letters only',
  },
} as const;
