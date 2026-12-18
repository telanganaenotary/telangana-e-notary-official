import Script from "next/script";
import { gaMeasurementId } from "@/lib/env/public";

// Cookieless GA4 consent default (docs/04 A10.2). Must run before gtag.js, so it is a
// beforeInteractive script rendered by the (site) root layout. With storage denied GA4 sends
// cookieless pings and sets no _ga cookie. Renders nothing unless the measurement ID is set.

const CONSENT_DEFAULT = [
  "window.dataLayer=window.dataLayer||[];",
  "function gtag(){dataLayer.push(arguments)}",
  "gtag('consent','default',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});",
  "gtag('set',{allow_google_signals:false,allow_ad_personalization_signals:false});",
].join("");

export function GaConsentDefault() {
  if (!gaMeasurementId) return null;
  return (
    // Rendered by the (site) root layout, which is where beforeInteractive is required (docs/04 10.2);
    // the rule only recognises app/ files, so it cannot see that from src/components.
    // eslint-disable-next-line @next/next/no-before-interactive-script-outside-document
    <Script id="ga-consent-default" strategy="beforeInteractive">
      {CONSENT_DEFAULT}
    </Script>
  );
}
