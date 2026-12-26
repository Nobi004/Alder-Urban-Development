import type { Legal } from "@/lib/admin/types";

/**
 * Draft legal texts, in the shape `GET /legal/{page_type}` returns. Written to
 * show the layout: they are not legal advice, name no law and make no promise.
 * The page says so above them.
 */
export const demoLegal: Record<
  "privacy" | "terms",
  Pick<Legal, "title_en" | "title_ar" | "body_en" | "body_ar">
> = {
  privacy: {
    title_en: "Privacy",
    title_ar: "الخصوصية",
    body_en: [
      "This page explains what happens to personal information when you visit this website or write to us.",
      "## When you visit",
      "You can read this website without an account and without telling us who you are. Like most websites, our servers may keep technical records, such as the page requested and the time, to keep the site safe and working.",
      "## When you write to us",
      "If you send an email or call, we use what you tell us to answer you. If you apply for a job, we use your application to decide about that role.",
      "## Who sees it",
      "Only the people who need it for your request. We do not sell personal information.",
      "## Your choices",
      "You can ask what we hold about you, ask us to correct it or ask us to delete it. Use the details on the contact page.",
    ].join("\n\n"),
    body_ar: [
      "توضح هذه الصفحة ما يحدث لمعلوماتك الشخصية عند زيارة هذا الموقع أو مراسلتنا.",
      "## عند الزيارة",
      "يمكنك قراءة هذا الموقع دون حساب ودون أن تخبرنا من أنت. ومثل معظم المواقع، قد تحتفظ خوادمنا بسجلات تقنية، مثل الصفحة المطلوبة والوقت، للحفاظ على أمان الموقع وعمله.",
      "## عند مراسلتنا",
      "إذا أرسلت بريدًا إلكترونيًا أو اتصلت بنا، نستخدم ما تخبرنا به للرد عليك. وإذا تقدّمت لوظيفة، نستخدم طلبك لاتخاذ قرار بشأنها.",
      "## من يطّلع عليها",
      "فقط من يحتاج إليها لتلبية طلبك. ولا نبيع المعلومات الشخصية.",
      "## خياراتك",
      "يمكنك أن تسألنا عمّا نحتفظ به عنك، أو أن تطلب تصحيحه أو حذفه. استخدم بيانات صفحة التواصل.",
    ].join("\n\n"),
  },
  terms: {
    title_en: "Terms of use",
    title_ar: "شروط الاستخدام",
    body_en: [
      "By using this website you agree to the points below.",
      "## What this site is for",
      "The website gives general information about the group. It is not an offer, and it does not replace a contract.",
      "## Content",
      "Texts, pictures, films and the logo belong to the group or are used under licence. Please ask before you copy them.",
      "## Links",
      "Links to other websites are there to help. We do not control what those websites say.",
      "## Changes",
      "We may correct or change this website and these terms. The version on this page is the current one.",
    ].join("\n\n"),
    body_ar: [
      "باستخدامك هذا الموقع فإنك توافق على ما يلي.",
      "## الغرض من الموقع",
      "يقدّم الموقع معلومات عامة عن المجموعة. وهو ليس عرضًا تعاقديًا ولا يحل محل أي عقد.",
      "## المحتوى",
      "النصوص والصور والأفلام والشعار ملك للمجموعة أو مستخدمة بموجب ترخيص. نرجو أن تستأذن قبل نسخها.",
      "## الروابط",
      "وُضعت الروابط إلى مواقع أخرى للمساعدة، ولا نتحكم في محتوى تلك المواقع.",
      "## التغييرات",
      "قد نصحّح هذا الموقع وهذه الشروط أو نغيّرها. والنسخة المنشورة في هذه الصفحة هي السارية.",
    ].join("\n\n"),
  },
};
