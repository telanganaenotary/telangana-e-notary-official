import { Body, Container, Head, Hr, Html, Preview, Section, Text, render } from "@react-email/components";
import type { ReactElement, ReactNode } from "react";
import { common } from "@/content/en/common";
import { SITE } from "@/data/site";

// Shared React Email layout (docs/04 A7): brand header, the non-affiliation line, the body, and a
// footer slot. Inline styles only, system fonts, no images and no remote assets.
//
// User-supplied text is only ever rendered as React text children, so React escapes it. Nothing here
// turns text into a link: links are written by the template (`Link`) and never come from user input.

export const EMAIL_STYLES = {
  body: { backgroundColor: "#f4f4f5", fontFamily: "Arial, Helvetica, sans-serif", margin: 0, padding: "16px 0" },
  container: { backgroundColor: "#ffffff", maxWidth: "600px", margin: "0 auto", padding: 0, border: "1px solid #e4e4e7" },
  header: { backgroundColor: "#0f3d2e", padding: "16px 24px" },
  brand: { color: "#ffffff", fontSize: "18px", fontWeight: 700, margin: 0 },
  strip: { backgroundColor: "#fffbeb", borderBottom: "1px solid #d97706", padding: "8px 24px" },
  stripText: { color: "#92400e", fontSize: "13px", lineHeight: "18px", margin: 0 },
  content: { padding: "20px 24px" },
  footer: { padding: "0 24px 20px" },
  footerText: { color: "#52525b", fontSize: "12px", lineHeight: "18px", margin: "0 0 6px" },
  text: { color: "#18181b", fontSize: "14px", lineHeight: "22px", margin: "0 0 10px" },
  label: { color: "#52525b", fontSize: "12px", lineHeight: "18px", margin: "12px 0 2px", textTransform: "uppercase" as const },
  heading: { color: "#0f3d2e", fontSize: "15px", fontWeight: 700, lineHeight: "22px", margin: "18px 0 6px" },
  hr: { borderColor: "#e4e4e7", margin: "16px 0" },
} as const;

export interface EmailLayoutProps {
  /** Inbox preview line. Do not put personal data here. */
  readonly preview: string;
  readonly children: ReactNode;
  /** Template-specific footer lines, shown above the shared non-affiliation footer. */
  readonly footer?: ReactNode;
}

export function EmailLayout({ preview, children, footer }: EmailLayoutProps) {
  return (
    <Html lang="en">
      <Head />
      <Preview>{preview}</Preview>
      <Body style={EMAIL_STYLES.body}>
        <Container style={EMAIL_STYLES.container}>
          <Section style={EMAIL_STYLES.header}>
            <Text style={EMAIL_STYLES.brand}>{SITE.brand}</Text>
          </Section>
          <Section style={EMAIL_STYLES.strip}>
            <Text style={EMAIL_STYLES.stripText}>{common.nonAffiliation}</Text>
          </Section>
          <Section style={EMAIL_STYLES.content}>{children}</Section>
          <Hr style={EMAIL_STYLES.hr} />
          <Section style={EMAIL_STYLES.footer}>
            {footer}
            <Text style={EMAIL_STYLES.footerText}>{SITE.legalName}</Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

export interface RenderedEmail {
  readonly subject: string;
  readonly html: string;
  readonly text: string;
}

/** HTML and plain-text parts of one element. */
export async function renderParts(element: ReactElement): Promise<{ html: string; text: string }> {
  const [html, text] = await Promise.all([render(element), render(element, { plainText: true })]);
  return { html, text };
}
