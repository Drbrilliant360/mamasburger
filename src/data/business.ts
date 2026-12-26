/** Facts about the restaurant. Change them here and the whole site follows. */
export const business = {
  name: "Big Mamma's Burger",
  /** From the printed menu. */
  phone: "+255702559333",
  phoneDisplay: "+255 702 559 333",
  whatsapp: "255702559333",
  instagram: "https://www.instagram.com/bigmammasburger/",
  /** Address comes from search results for the Instagram profile. Confirm before launch. */
  address: "Bagamoyo Road, Dar es Salaam",
  timeZone: "Africa/Dar_es_Salaam",
  /** From the restaurant's "Operating hours" post, 11 Nov 2026: 11:00 AM to 12:00 AM, Monday to Saturday.
   *  Sunday first. null = closed. Minutes are counted from midnight; 24 * 60 is midnight at the end of that day. */
  hours: [
    null,
    { open: 11 * 60, close: 24 * 60 },
    { open: 11 * 60, close: 24 * 60 },
    { open: 11 * 60, close: 24 * 60 },
    { open: 11 * 60, close: 24 * 60 },
    { open: 11 * 60, close: 24 * 60 },
    { open: 11 * 60, close: 24 * 60 },
  ] as ({ open: number; close: number } | null)[],
  /** No fee list is published, so the restaurant confirms the fee with the customer. */
  deliveryFeeText: "We'll confirm the delivery fee when we call you.",
} as const;
