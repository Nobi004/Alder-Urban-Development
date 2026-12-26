import type { News } from "@/lib/admin/types";

/**
 * Demo articles, in the shape `GET /news` returns. Invented: no people,
 * partners, places or certificates are named, and none may be added.
 */
export const demoNews: readonly Pick<
  News,
  | "id"
  | "slug"
  | "title_en"
  | "title_ar"
  | "body_en"
  | "body_ar"
  | "featured_image_url"
  | "published_at"
>[] = [
  {
    id: "demo-a-second-cold-store",
    slug: "a-second-cold-store",
    title_en: "A second cold store for fresh produce",
    title_ar: "مخزن تبريد ثانٍ للمنتجات الطازجة",
    body_en: [
      "Our second cold store is now taking fruit and vegetables straight from the grower. Produce moves from the truck into the right temperature in one step, without waiting on the dock.",
      "The store has separate rooms for chilled and frozen goods, and its own loading bays, so outgoing deliveries no longer share space with arrivals.",
    ].join("\n\n"),
    body_ar: [
      "بدأ مخزن التبريد الثاني استقبال الفواكه والخضار من المزارع مباشرة. تنتقل المنتجات من الشاحنة إلى درجة الحرارة المناسبة في خطوة واحدة، دون انتظار على رصيف التحميل.",
      "يضم المخزن غرفًا منفصلة للمنتجات المبرّدة والمجمّدة، وأرصفة تحميل خاصة به، فلم تعد الشحنات الصادرة تشارك الواردة المساحة نفسها.",
    ].join("\n\n"),
    featured_image_url: "/media/footage/still-storage.jpg",
    published_at: "2026-11-18T09:00:00Z",
  },
  {
    id: "demo-a-new-station-design",
    slug: "a-new-station-design",
    title_en: "A new station design, brighter and easier to use",
    title_ar: "تصميم جديد لمحطاتنا: إضاءة أوضح واستخدام أسهل",
    body_en: [
      "The first station in our new design is open. Wider lanes, even light under the canopy and one clear route from entrance to exit make a stop shorter and calmer.",
      "The shop now faces the pumps, so drivers can see it is open before they park. We will bring the same layout to other stations step by step.",
    ].join("\n\n"),
    body_ar: [
      "افتُتحت أول محطة بتصميمنا الجديد. مسارات أوسع وإضاءة متجانسة تحت المظلة وطريق واحد واضح من المدخل إلى المخرج، ليكون التوقف أقصر وأكثر راحة.",
      "يواجه المتجر المضخات الآن، فيرى السائق أنه مفتوح قبل أن يوقف مركبته. وسنطبّق التصميم نفسه في محطات أخرى تدريجيًا.",
    ].join("\n\n"),
    featured_image_url: "/media/footage/still-station.jpg",
    published_at: "2026-10-27T09:00:00Z",
  },
  {
    id: "demo-overnight-to-breakfast",
    slug: "overnight-to-breakfast",
    title_en: "From the evening truck to the breakfast table",
    title_ar: "من شاحنة المساء إلى مائدة الفطور",
    body_en: [
      "Fruit loaded in the evening is now on the breakfast table in our hotels the next morning. One team plans the order, the route and the delivery window together.",
      "Kitchens order against what is in the cold store that day, which means fresher menus and less waste.",
    ].join("\n\n"),
    body_ar: [
      "الفاكهة التي تُحمَّل مساءً تصل الآن إلى مائدة الفطور في فنادقنا صباح اليوم التالي. فريق واحد يخطّط للطلب والمسار وموعد التسليم معًا.",
      "تطلب المطابخ وفق المتوفر في مخزن التبريد في اليوم نفسه، فتكون القوائم أطزج والهدر أقل.",
    ].join("\n\n"),
    featured_image_url: "/media/footage/still-lobby.jpg",
    published_at: "2026-09-30T09:00:00Z",
  },
  {
    id: "demo-rooms-refreshed",
    slug: "rooms-refreshed",
    title_en: "Guest rooms refreshed, one floor at a time",
    title_ar: "تجديد غرف الضيوف، طابقًا بعد طابق",
    body_en: [
      "We are renewing our guest rooms floor by floor, so the hotel stays open and quiet while the work goes on.",
      "The new rooms have warmer light, better desks and more places to charge a phone. Guests asked for all three.",
    ].join("\n\n"),
    body_ar: [
      "نجدّد غرف الضيوف طابقًا بعد طابق، ليبقى الفندق مفتوحًا وهادئًا أثناء العمل.",
      "تتميّز الغرف الجديدة بإضاءة أدفأ ومكاتب أفضل ومقابس شحن أكثر، وهي أمور طلبها ضيوفنا.",
    ].join("\n\n"),
    featured_image_url: "/media/gallery/room-3.jpg",
    published_at: "2026-08-19T09:00:00Z",
  },
  {
    id: "demo-quieter-night-fleet",
    slug: "quieter-night-fleet",
    title_en: "A better-planned night fleet",
    title_ar: "أسطول ليلي بتخطيط أفضل",
    body_en: [
      "Most of our deliveries travel at night, when roads are clear and the air is cooler. New route planning groups stops by district, so each truck drives fewer kilometres.",
      "Drivers see their full route before they leave, and stores know when to expect them.",
    ].join("\n\n"),
    body_ar: [
      "تنطلق معظم شحناتنا ليلًا، حين تخلو الطرق ويبرد الجو. ويجمع التخطيط الجديد نقاط التسليم حسب الحي، فتقطع كل شاحنة كيلومترات أقل.",
      "يرى السائق مساره كاملًا قبل الانطلاق، ويعرف كل متجر موعد وصول شحنته.",
    ].join("\n\n"),
    featured_image_url: "/media/footage/still-truck.jpg",
    published_at: "2026-07-08T09:00:00Z",
  },
  {
    id: "demo-harvest-season-begins",
    slug: "harvest-season-begins",
    title_en: "Harvest season planning begins",
    title_ar: "بدء التخطيط لموسم الحصاد",
    body_en: [
      "Before the first fruit is picked, our buyers and warehouse teams agree volumes with growers. That way crates, trucks and cold rooms are ready on the day.",
      "Planning early keeps prices steadier for growers and shelves fuller for customers.",
    ].join("\n\n"),
    body_ar: [
      "قبل قطف أول ثمرة، يتفق فريقا المشتريات والمستودعات مع المزارعين على الكميات، لتكون الصناديق والشاحنات وغرف التبريد جاهزة في الموعد.",
      "التخطيط المبكر يعني أسعارًا أكثر استقرارًا للمزارعين ورفوفًا أكثر امتلاءً للعملاء.",
    ].join("\n\n"),
    featured_image_url: "/media/footage/still-harvest.jpg",
    published_at: "2026-06-14T09:00:00Z",
  },
];
