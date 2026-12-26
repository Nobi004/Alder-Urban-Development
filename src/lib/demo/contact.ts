/**
 * Demo contact details. `example.com` is reserved, and no Saudi subscriber
 * number starts with 000, so neither can reach a real person.
 */
export const demoContact = {
  phone: "+966 11 000 0000",
  email: "info@example.com",
  en: {
    address: "Alder House, Riyadh, Saudi Arabia",
    hours: "Sunday to Thursday, 8:00 to 17:00",
  },
  ar: {
    address: "مبنى ألدر، الرياض، المملكة العربية السعودية",
    hours: "من الأحد إلى الخميس، 8:00 إلى 17:00",
  },
} as const;
