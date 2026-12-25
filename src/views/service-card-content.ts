import type { ServiceCardTag } from "@/components/services/service-card";
import { SERVICE_PHOTOS, SERVICE_TAG_STYLE, type ServicePhoto } from "@/data/service-media";
import { DENOMINATIONS } from "@/data/stamp/denominations";
import type { ServiceKey } from "@/lib/domain/services/keys";
import { fillTemplate } from "@/lib/i18n/fill-template";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { INTL_LOCALE, type Locale } from "@/lib/i18n/locales";

// Photo, alt text and metadata pill for one glass service card, shared by the home page and
// /services so both show the same 9 photos (src/data/service-media.ts). The e-bond pill's
// `{min}`/`{max}` come from the stamp denominations, so the range never drifts from the form.

export function serviceCardContent(key: ServiceKey, lang: Locale): { photo: ServicePhoto; photoAlt: string; tag: ServiceCardTag } {
  const copy = getDictionary(lang).servicesStatic.services[key];
  const rupees = new Intl.NumberFormat(INTL_LOCALE[lang], { style: "currency", currency: "INR", maximumFractionDigits: 0 });
  const faceValues = DENOMINATIONS.map((d) => d.faceValueInr);
  const style = SERVICE_TAG_STYLE[key];
  return {
    photo: SERVICE_PHOTOS[key],
    photoAlt: copy.photoAlt,
    tag: {
      label: fillTemplate(copy.cardTag, { min: rupees.format(Math.min(...faceValues)), max: rupees.format(Math.max(...faceValues)) }),
      tone: style.tone,
      figure: style.figure === true,
    },
  };
}
