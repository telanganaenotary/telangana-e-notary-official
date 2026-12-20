import Link from "next/link";
import { Container } from "@/components/layout/container";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { DEFAULT_LOCALE } from "@/lib/i18n/locales";

// Site 404 inside the (site) layout, so it keeps the header, footer and non-affiliation strip.
// Unmatched URLs outside any route are handled by src/app/global-not-found.tsx.

export default function NotFound() {
  const { notFound } = getDictionary(DEFAULT_LOCALE).common;
  return (
    <Container className="py-12 md:py-20">
      <h1 className="text-h1 font-semibold tracking-[-0.02em] text-text">{notFound.title}</h1>
      <p className="mt-4 max-w-prose text-body-lg text-text-secondary">{notFound.body}</p>
      <ul className="mt-6 flex flex-col gap-2">
        {notFound.links.map((link) => (
          <li key={link.href}>
            <Link href={link.href} className="inline-flex min-h-11 items-center font-semibold text-teal-700 underline underline-offset-4 hover:text-teal-800">
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </Container>
  );
}
