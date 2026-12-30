import type {
  BlogArticle,
  BrandLintIssue,
  DemoTemplate,
  LegalDocumentVersion,
  MediaAssetItem,
  SubscriptionPlanConfig,
  WebsiteBrandSettings,
} from '../types/superAdmin';

const FORBIDDEN_COMPETITOR_TERMS = [
  'elmenus',
  'talabat',
  'instashop',
  'favyo',
  'menoo',
  'منيوز',
  'طلبات',
];

const REVIEW_GATING_PATTERNS = [
  'حجب التقييمات',
  'فلترة التقييمات',
  'إخفاء التقييم السلبي',
  'إخفاء التقييمات السلبية',
  'filter negative review',
  'block bad review',
  'hide negative review',
  'gate google review',
];

const PLACEHOLDER_OR_FAKE_PATTERNS = [
  'lorem ipsum',
  '01000000000',
  'test@example',
  'starbucks',
  'mcdonald',
  'burger king',
];

const EMOJI_REGEX = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

function scanSharedTextRules(
  text: string,
  field: string,
  issues: BrandLintIssue[],
  options: { disallowEmoji?: boolean; checkShortMenu?: boolean } = {}
) {
  const lower = text.toLowerCase();

  for (const term of FORBIDDEN_COMPETITOR_TERMS) {
    if (lower.includes(term)) {
      issues.push({
        severity: 'error',
        field,
        messageAr: `ممنوع ذكر اسم منافس (${term}) داخل المحتوى العام.`,
        messageEn: `Forbidden competitor reference ("${term}") detected in public copy.`,
      });
    }
  }

  for (const gating of REVIEW_GATING_PATTERNS) {
    if (lower.includes(gating)) {
      issues.push({
        severity: 'error',
        field,
        messageAr:
          'ممنوع استخدام صياغة توحي بحجب أو فلترة تقييمات جوجل — يجب بقاء رابط التقييم متاحاً للجميع.',
        messageEn:
          'Google Review gating/filtering phrasing is prohibited; review link must remain open to all.',
      });
    }
  }

  for (const fake of PLACEHOLDER_OR_FAKE_PATTERNS) {
    if (lower.includes(fake)) {
      issues.push({
        severity: 'warning',
        field,
        messageAr: `تم رصد نص تجريبي أو علامة محمية (${fake}) — يُنصح بالاستبدال بمثال واقعي.`,
        messageEn: `Placeholder or trademarked sample ("${fake}") found; use realistic examples.`,
      });
    }
  }

  if (lower.includes('support@mot7km.com')) {
    issues.push({
      severity: 'error',
      field,
      messageAr: 'استخدم البريد الموحد support@mot7km.store بدلاً من support@mot7km.com.',
      messageEn: 'Use unified email support@mot7km.store instead of legacy support@mot7km.com.',
    });
  }

  if (options.checkShortMenu) {
    if (text.includes('منيوك') || text.includes('منيو إلكتروني') || text.includes('منيو رقمي')) {
      if (!text.includes('منيو مطعمك') && !text.includes('منيو مكانك')) {
        issues.push({
          severity: 'warning',
          field,
          messageAr: 'يفضّل استخدام الصياغة المعتمدة: "منيو مطعمك" أو "منيو مكانك".',
          messageEn: 'Prefer approved Arabic phrasing: "منيو مطعمك" or "منيو مكانك".',
        });
      }
    }
  }

  if (options.disallowEmoji && EMOJI_REGEX.test(text)) {
    issues.push({
      severity: 'warning',
      field,
      messageAr: 'يُمنع استخدام الإيموجي داخل عناصر الواجهة الثابتة؛ اعتمد على أيقونات SVG.',
      messageEn: 'Avoid raw emojis in UI chrome elements; rely on lucide-react SVG icons.',
    });
  }
}

export function lintWebsiteSettings(settings: WebsiteBrandSettings): BrandLintIssue[] {
  const issues: BrandLintIssue[] = [];

  if (!/^201[0125]\d{8}$/.test(settings.whatsappNumber.trim())) {
    issues.push({
      severity: 'error',
      field: 'whatsappNumber',
      messageAr: 'رقم الواتساب يجب أن يكون بصيغة دولية مصرية مثل 201289099780.',
      messageEn: 'WhatsApp number must match Egyptian international format e.g. 201289099780.',
    });
  }

  if (!/^01[0125]\d{8}$/.test(settings.instaPayNumber.trim())) {
    issues.push({
      severity: 'warning',
      field: 'instaPayNumber',
      messageAr: 'تأكد من صحة رقم إنستاباي المصري (11 رقماً يبدأ بـ 01).',
      messageEn: 'Verify Egyptian InstaPay mobile number (11 digits starting with 01).',
    });
  }

  const emails: Array<[string, string]> = [
    ['supportEmail', settings.supportEmail],
    ['privacyEmail', settings.privacyEmail],
    ['legalEmail', settings.legalEmail],
  ];
  for (const [field, email] of emails) {
    if (!email.includes('@') || email.toLowerCase().includes('mot7km.com')) {
      issues.push({
        severity: 'error',
        field,
        messageAr: 'يجب أن ينتهي البريد الرسمي بنطاق mot7km.store الصحيح.',
        messageEn: 'Official contact email must use the mot7km.store domain.',
      });
    }
  }

  for (const [key, url] of Object.entries(settings.socials)) {
    if (url.trim() && !url.trim().startsWith('https://')) {
      issues.push({
        severity: 'error',
        field: `socials.${key}`,
        messageAr: `رابط ${key} يجب أن يبدأ بـ https://`,
        messageEn: `${key} URL must start with https://`,
      });
    }
  }

  if (settings.revalidateWebhookUrl.trim() && !settings.revalidateWebhookUrl.startsWith('https://')) {
    issues.push({
      severity: 'warning',
      field: 'revalidateWebhookUrl',
      messageAr: 'يفضل استخدام رابط HTTPS لنقطة تحديث الكاش (ISR Revalidate Webhook).',
      messageEn: 'Use HTTPS for the ISR Revalidate webhook endpoint.',
    });
  }

  if (settings.announcementBanner.enabled) {
    if (!settings.announcementBanner.textAr.trim() || !settings.announcementBanner.textEn.trim()) {
      issues.push({
        severity: 'error',
        field: 'announcementBanner',
        messageAr: 'يجب تعبئة نص شريط الإعلان بالعربية والإنجليزية معاً عند تفعيله.',
        messageEn: 'Both Arabic and English announcement banner copy are required when enabled.',
      });
    }
    scanSharedTextRules(settings.announcementBanner.textAr, 'announcementBanner.textAr', issues, {
      disallowEmoji: true,
      checkShortMenu: true,
    });
    scanSharedTextRules(settings.announcementBanner.textEn, 'announcementBanner.textEn', issues, {
      disallowEmoji: true,
    });
  }

  if (settings.maintenanceBanner.enabled) {
    if (!settings.maintenanceBanner.messageAr.trim() || !settings.maintenanceBanner.messageEn.trim()) {
      issues.push({
        severity: 'error',
        field: 'maintenanceBanner',
        messageAr: 'يجب تعبئة رسالة الصيانة باللغتين عند تفعيلها.',
        messageEn: 'Both Arabic and English maintenance messages are required when enabled.',
      });
    }
  }

  return issues;
}

export function lintSubscriptionPlan(plan: SubscriptionPlanConfig): BrandLintIssue[] {
  const issues: BrandLintIssue[] = [];

  if (plan.annualPriceEgp > plan.monthlyPriceEgp * 12) {
    issues.push({
      severity: 'error',
      field: `plan.${plan.planId}.annualPriceEgp`,
      messageAr: `السعر السنوي (${plan.annualPriceEgp}) لا يمكن أن يتجاوز 12 × الشهري (${plan.monthlyPriceEgp * 12}).`,
      messageEn: `Annual price (${plan.annualPriceEgp}) cannot exceed 12x monthly (${plan.monthlyPriceEgp * 12}).`,
    });
  }

  if (
    plan.foundingMonthlyEgp !== undefined &&
    plan.monthlyPriceEgp > 0 &&
    plan.foundingMonthlyEgp > plan.monthlyPriceEgp
  ) {
    issues.push({
      severity: 'error',
      field: `plan.${plan.planId}.foundingMonthlyEgp`,
      messageAr: 'سعر المؤسسين لا يمكن أن يكون أعلى من السعر الشهري الأساسي.',
      messageEn: 'Founding 30 price cannot exceed standard monthly price.',
    });
  }

  if ((plan.featuresAr?.length ?? 0) === 0 || (plan.featuresEn?.length ?? 0) === 0) {
    issues.push({
      severity: 'warning',
      field: `plan.${plan.planId}.features`,
      messageAr: 'يُنصح بإضافة قائمة المميزات بالعربية والإنجليزية للباقة.',
      messageEn: 'Populate both Arabic and English feature bullets before publishing.',
    });
  }

  return issues;
}

export function lintBlogArticle(article: BlogArticle): BrandLintIssue[] {
  const issues: BrandLintIssue[] = [];

  if (!article.slug.trim() || !/^[a-z0-9-]+$/.test(article.slug.trim())) {
    issues.push({
      severity: 'error',
      field: 'slug',
      messageAr: 'الرابط المختصر (Slug) يجب أن يحتوي على أحرف إنجليزية صغيرة وأرقام وشرطات فقط.',
      messageEn: 'Slug must contain only lowercase letters, numbers, and hyphens.',
    });
  }

  if (!article.titleAr.trim() || !article.titleEn.trim()) {
    issues.push({
      severity: 'error',
      field: 'title',
      messageAr: 'يجب إدخال عنوان المقال باللغتين العربية والإنجليزية.',
      messageEn: 'Both Arabic and English titles are required.',
    });
  }

  if (!article.excerptAr.trim() || !article.excerptEn.trim()) {
    issues.push({
      severity: 'error',
      field: 'excerpt',
      messageAr: 'يجب إدخال الملخص (Excerpt) باللغتين العربية والإنجليزية.',
      messageEn: 'Both Arabic and English excerpts are required.',
    });
  }

  if (article.sections.length === 0) {
    issues.push({
      severity: 'error',
      field: 'sections',
      messageAr: 'يجب إضافة قسم واحد على الأقل داخل المقال قبل النشر.',
      messageEn: 'Add at least one content section before publishing.',
    });
  }

  for (const sec of article.sections) {
    if (!sec.headingAr.trim() || !sec.headingEn.trim()) {
      issues.push({
        severity: 'error',
        field: `section.${sec.anchorId}`,
        messageAr: `القسم "${sec.anchorId || 'بدون معرف'}" ينقصه عنوان بالعربية أو الإنجليزية.`,
        messageEn: `Section "${sec.anchorId || 'unnamed'}" is missing AR or EN heading.`,
      });
    }
    scanSharedTextRules(sec.headingAr, `section.${sec.anchorId}.headingAr`, issues, {
      checkShortMenu: true,
    });
    scanSharedTextRules(sec.paragraphsAr.join('\n'), `section.${sec.anchorId}.paragraphsAr`, issues, {
      checkShortMenu: true,
    });
    scanSharedTextRules(sec.paragraphsEn.join('\n'), `section.${sec.anchorId}.paragraphsEn`, issues);
  }

  if (article.coverWebpUrl.trim() && !article.coverWebpUrl.toLowerCase().includes('.webp')) {
    issues.push({
      severity: 'warning',
      field: 'coverWebpUrl',
      messageAr: 'يُفضل أن تكون صورة الغلاف بصيغة WebP (16:9).',
      messageEn: 'Cover image should use optimized WebP format (16:9).',
    });
  }

  if (article.ogWidth !== 1200 || article.ogHeight !== 630) {
    issues.push({
      severity: 'error',
      field: 'ogDimensions',
      messageAr: `أبعاد صورة OG يجب أن تكون 1200×630 (الحالي: ${article.ogWidth}×${article.ogHeight}).`,
      messageEn: `OG image dimensions must be 1200x630 (currently ${article.ogWidth}x${article.ogHeight}).`,
    });
  }

  scanSharedTextRules(article.titleAr, 'titleAr', issues, {
    disallowEmoji: true,
    checkShortMenu: true,
  });
  scanSharedTextRules(article.titleEn, 'titleEn', issues, { disallowEmoji: true });
  scanSharedTextRules(article.excerptAr, 'excerptAr', issues, { checkShortMenu: true });
  scanSharedTextRules(article.excerptEn, 'excerptEn', issues);

  return issues;
}

export function lintDemoTemplate(template: DemoTemplate, featuredCount: number): BrandLintIssue[] {
  const issues: BrandLintIssue[] = [];

  if (!template.liveUrl.startsWith('https://menu.mot7km.store')) {
    issues.push({
      severity: 'warning',
      field: 'liveUrl',
      messageAr: 'يفضّل أن ينتمي رابط القالب الحي إلى نطاق menu.mot7km.store.',
      messageEn: 'Template live_url should belong to menu.mot7km.store.',
    });
  }

  if (template.imageUrl.trim() && !template.imageUrl.toLowerCase().includes('.webp')) {
    issues.push({
      severity: 'warning',
      field: 'imageUrl',
      messageAr: 'استخدم صورة WebP محسّنة للقوالب.',
      messageEn: 'Use optimized WebP image format for templates.',
    });
  }

  if (featuredCount !== 4) {
    issues.push({
      severity: 'warning',
      field: 'isFeaturedOnHome',
      messageAr: `الصفحة الرئيسية تعرض 4 قوالب بالضبط (المحددة حالياً: ${featuredCount}).`,
      messageEn: `Home Showcase requires 4 featured templates (currently ${featuredCount}).`,
    });
  }

  scanSharedTextRules(`${template.nameAr} ${template.descAr}`, 'demoAr', issues, {
    disallowEmoji: true,
    checkShortMenu: true,
  });
  scanSharedTextRules(`${template.nameEn} ${template.descEn}`, 'demoEn', issues, {
    disallowEmoji: true,
  });

  return issues;
}

export function lintLegalDocumentVersion(doc: LegalDocumentVersion): BrandLintIssue[] {
  const issues: BrandLintIssue[] = [];

  if (doc.summaryCards.length !== 3) {
    issues.push({
      severity: 'warning',
      field: 'summaryCards',
      messageAr: `يفضّل وجود 3 بطاقات ملخص تنفيذي أعلى الوثيقة (الحالي: ${doc.summaryCards.length}).`,
      messageEn: `Recommended 3 executive summary cards per legal document (currently ${doc.summaryCards.length}).`,
    });
  }

  if (doc.clauses.length === 0) {
    issues.push({
      severity: 'error',
      field: 'clauses',
      messageAr: 'لا يمكن نشر وثيقة قانونية بدون بنود.',
      messageEn: 'Cannot publish a legal document with 0 clauses.',
    });
  }

  for (const clause of doc.clauses) {
    if (!clause.titleAr.trim() || !clause.titleEn.trim() || !clause.bodyAr.trim() || !clause.bodyEn.trim()) {
      issues.push({
        severity: 'error',
        field: `clause.${clause.anchorId}`,
        messageAr: `البند "${clause.anchorId}" غير مكتمل بكلتا اللغتين العربية والإنجليزية.`,
        messageEn: `Clause "${clause.anchorId}" must have both AR and EN title & body.`,
      });
    }
    scanSharedTextRules(`${clause.titleAr} ${clause.bodyAr}`, `clause.${clause.anchorId}.ar`, issues);
    scanSharedTextRules(`${clause.titleEn} ${clause.bodyEn}`, `clause.${clause.anchorId}.en`, issues);
  }

  return issues;
}

export function lintMediaAsset(asset: MediaAssetItem): BrandLintIssue[] {
  const issues: BrandLintIssue[] = [];
  if (asset.usageTag === 'og_image' && (asset.width !== 1200 || asset.height !== 630)) {
    issues.push({
      severity: 'error',
      field: 'dimensions',
      messageAr: `صور OG يجب أن تكون بمقاس 1200×630 (الحالي: ${asset.width}×${asset.height}).`,
      messageEn: `OG assets must be 1200x630 (currently ${asset.width}x${asset.height}).`,
    });
  }
  if (asset.usageTag !== 'og_image' && asset.mimeType !== 'image/webp') {
    issues.push({
      severity: 'warning',
      field: 'mimeType',
      messageAr: 'يُوصى بصيغة WebP لأصول الواجهة والقوالب والمدونة.',
      messageEn: 'WebP format is recommended for templates, features, and covers.',
    });
  }
  if (asset.sizeKb > 500) {
    issues.push({
      severity: 'warning',
      field: 'sizeKb',
      messageAr: `حجم الصورة (${asset.sizeKb} KB) مرتفع؛ يفضّل ضغطها لأقل من 500 KB.`,
      messageEn: `Asset size (${asset.sizeKb} KB) exceeds recommended 500 KB target.`,
    });
  }
  return issues;
}
