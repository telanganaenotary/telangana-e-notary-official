import { about } from "@/content/en/about";
import { common } from "@/content/en/common";
import { contact } from "@/content/en/contact";
import { corporateDesk } from "@/content/en/corporate-desk";
import { documents } from "@/content/en/documents";
import { errors } from "@/content/en/errors";
import { errorPage } from "@/content/en/error-page";
import { forms } from "@/content/en/forms";
import { home } from "@/content/en/home";
import { legality } from "@/content/en/legality";
import { disclaimer } from "@/content/en/legal/disclaimer";
import { grievance } from "@/content/en/legal/grievance";
import { privacy } from "@/content/en/legal/privacy";
import { refund } from "@/content/en/legal/refund";
import { serviceDelivery } from "@/content/en/legal/service-delivery";
import { terms } from "@/content/en/legal/terms";
import { meeseva } from "@/content/en/meeseva";
import { nri } from "@/content/en/nri";
import { servicesStatic } from "@/content/en/services-static";

import type { Locale } from "./locales";

const en = {
  common,
  home,
  about,
  contact,
  corporateDesk,
  nri,
  legality,
  meeseva,
  documents,
  servicesStatic,
  errors,
  errorPage,
  forms,
  legal: { disclaimer, privacy, terms, refund, serviceDelivery, grievance },
} as const;

/** Every dictionary bundle for one locale. Phase 2 adds `te` with identical keys. */
export type Dictionary = typeof en;

function assertNever(value: never): never {
  throw new Error(`Unsupported locale: ${String(value)}`);
}

export function getDictionary(lang: Locale): Dictionary {
  switch (lang) {
    case "en":
      return en;
    default:
      return assertNever(lang);
  }
}
