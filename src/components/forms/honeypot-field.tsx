// HoneypotField (docs/03 A5.1 `meta.hp`, docs/04 A4.1). A text input a person never sees, named
// "website" so a bot is tempted to fill it. A filled value is rejected by the server (`hp` must stay
// empty). It is moved off-screen, not hidden with display:none (some bots skip hidden fields), and is
// removed from the tab order and from assistive technology. The label is still present for the rare
// reader that reaches it. Uncontrolled: EnquiryForm reads it from the form element on submit.

export const HONEYPOT_NAME = "website";

export function HoneypotField({ label }: { label: string }) {
  return (
    <div aria-hidden="true" className="absolute -left-[9999px] size-px overflow-hidden">
      <label htmlFor="enquiry-website">{label}</label>
      <input id="enquiry-website" type="text" name={HONEYPOT_NAME} tabIndex={-1} autoComplete="off" defaultValue="" />
    </div>
  );
}
