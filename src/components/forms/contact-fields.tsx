"use client";

import { useMemo, type ReactNode } from "react";
import { Controller, useFormContext, useWatch } from "react-hook-form";
import { useEnquiryForm } from "@/components/forms/enquiry-form-context";
import { countryName, PhoneField, useDisplayNames, type PhoneValue } from "@/components/forms/phone-field";
import { Field, TextInput } from "@/components/ui/field";
import { RadioGroup } from "@/components/ui/radio-group";
import { Select } from "@/components/ui/select";
import { DEFAULT_PHONE_COUNTRY, ISO_COUNTRIES, PHONE_COUNTRIES_PRIORITY } from "@/data/geo/countries";
import { TELANGANA_DISTRICT_OPTIONS } from "@/data/geo/telangana-districts";
import { fieldId, type EnquiryFormValues } from "@/lib/forms/helpers";

// ContactFields (docs/03 A5.1 `Contact`, docs/02 A6 rules 2 to 4). The contact part of every enquiry:
// name, phone, email, preferred contact, preferred language and where the person lives. The abroad
// fields (country, time zone, India-time call-back window) appear only after "I live outside India".
// Must be rendered inside <EnquiryForm>, which supplies the form, the copy and the error text.

export const CONTACT_DEFAULTS = {
  fullName: "",
  phone: { country: DEFAULT_PHONE_COUNTRY, national: "" },
  email: "",
  preferredContact: "call",
  preferredLanguage: "en",
  residency: { kind: "india", district: "" },
} as const;

const CALLBACK_WINDOWS = ["07-10", "10-13", "13-16", "16-19", "19-22"] as const;
const PREFERRED_CONTACT = ["call", "whatsapp", "email"] as const;
const LANGUAGES = ["en", "te", "hi", "ur"] as const;

function browserTimeZone(): string {
  try {
    return new Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return "";
  }
}

function supportedTimeZones(): string[] {
  try {
    return Intl.supportedValuesOf("timeZone");
  } catch {
    return [];
  }
}

function AbroadFields() {
  const { forms, fieldError } = useEnquiryForm();
  const { register } = useFormContext<EnquiryFormValues>();
  const c = forms.contact;
  const required = `(${forms.common.requiredMark})`;
  const names = useDisplayNames();
  const zones = useMemo(() => supportedTimeZones(), []);
  const countries = useMemo(() => {
    const priority = new Set<string>(PHONE_COUNTRIES_PRIORITY);
    const toOption = (code: string) => ({ code, label: countryName(code, names) });
    const rest = ISO_COUNTRIES.filter((code) => !priority.has(code))
      .map(toOption)
      .toSorted((a, b) => a.label.localeCompare(b.label, "en"));
    return [...PHONE_COUNTRIES_PRIORITY.filter((code) => code !== "IN").map(toOption), ...rest];
  }, [names]);

  const countryPath = "contact.residency.country";
  const zonePath = "contact.residency.timeZone";
  const windowPath = "contact.residency.callbackWindowIst";

  return (
    <>
      <Field id={fieldId(countryPath)} label={c.fields.country.label} hint={c.fields.country.why} error={fieldError(countryPath)} requiredLabel={required}>
        {(control_) => (
          <Select {...control_} autoComplete="country" {...register(countryPath)} defaultValue="">
            <option value="">{forms.common.selectPlaceholder}</option>
            {countries.map((option) => (
              <option key={option.code} value={option.code}>
                {option.label}
              </option>
            ))}
          </Select>
        )}
      </Field>

      <Field
        id={fieldId(zonePath)}
        label={c.fields.timeZone.label}
        hint={`${c.fields.timeZone.hint ?? ""} ${c.fields.timeZone.why ?? ""}`.trim()}
        error={fieldError(zonePath)}
        requiredLabel={required}
      >
        {(control_) => (
          <>
            <TextInput
              {...control_}
              {...register(zonePath)}
              defaultValue={browserTimeZone()}
              list="contact-timezones"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
            />
            <datalist id="contact-timezones">
              {zones.map((zone) => (
                <option key={zone} value={zone} />
              ))}
            </datalist>
          </>
        )}
      </Field>

      <Field id={fieldId(windowPath)} label={c.fields.callbackWindow.label} hint={c.fields.callbackWindow.why} error={fieldError(windowPath)} requiredLabel={required}>
        {(control_) => (
          <Select {...control_} {...register(windowPath)} defaultValue="">
            <option value="">{forms.common.selectPlaceholder}</option>
            {CALLBACK_WINDOWS.map((value) => (
              <option key={value} value={value}>
                {c.callbackWindow[value]}
              </option>
            ))}
          </Select>
        )}
      </Field>
    </>
  );
}

interface ContactFieldsProps {
  /** Service fields shown straight after the full name (document drafting: the parties). */
  afterFullName?: ReactNode;
  /**
   * Leave the full name out: the service's own fields supply it (advocate notice: the first party's
   * name, copied into `contact.fullName` by EnquiryForm). `afterFullName` then takes its place.
   */
  hideFullName?: boolean;
  /** The work email is required (Corporate Legal Desk), not optional. */
  emailRequired?: boolean;
}

export function ContactFields({ afterFullName, hideFullName = false, emailRequired = false }: ContactFieldsProps = {}) {
  const { forms, errors, fieldError, fieldErrorKey } = useEnquiryForm();
  const { control, register } = useFormContext<EnquiryFormValues>();
  const kind = useWatch({ control, name: "contact.residency.kind" });
  const c = forms.contact;
  const required = `(${forms.common.requiredMark})`;
  const optional = `(${forms.common.optionalMark})`;

  const phoneErrorKey = fieldErrorKey("contact.phone.national") ?? fieldErrorKey("contact.phone");

  return (
    <fieldset className="flex min-w-0 flex-col gap-5">
      <legend className="mb-1 text-h2 font-semibold text-text">{c.heading}</legend>
      <p className="text-text-secondary">{c.intro}</p>

      {hideFullName ? null : (
        <Field id={fieldId("contact.fullName")} label={c.fields.fullName.label} hint={c.fields.fullName.why} error={fieldError("contact.fullName")} requiredLabel={required}>
          {(control_) => <TextInput {...control_} autoComplete="name" {...register("contact.fullName")} />}
        </Field>
      )}

      {afterFullName}

      <Controller
        control={control}
        name="contact.phone"
        render={({ field }) => {
          const value = field.value as Partial<PhoneValue> | undefined;
          return (
            <PhoneField
              id={fieldId("contact.phone")}
              value={{ country: value?.country ?? DEFAULT_PHONE_COUNTRY, national: value?.national ?? "" }}
              onChange={field.onChange}
              onBlur={field.onBlur}
              errorKey={phoneErrorKey}
              contact={c}
              phone={forms.phone}
              errors={errors}
              requiredLabel={required}
            />
          );
        }}
      />

      <Field id={fieldId("contact.email")} label={c.fields.email.label} hint={`${c.fields.email.hint ?? ""} ${c.fields.email.why ?? ""}`.trim()} error={fieldError("contact.email")} {...(emailRequired ? { requiredLabel: required } : { optionalLabel: optional })}>
        {(control_) => (
          <TextInput {...control_} type="email" inputMode="email" autoComplete="email" autoCapitalize="off" spellCheck={false} {...register("contact.email")} />
        )}
      </Field>

      <RadioGroup
        id={fieldId("contact.preferredContact")}
        name="contact.preferredContact"
        legend={c.fields.preferredContact.label}
        requiredLabel={required}
        error={fieldError("contact.preferredContact")}
        options={PREFERRED_CONTACT.map((value) => ({ value, label: c.preferredContact[value] }))}
        inputProps={register("contact.preferredContact")}
      />

      <Field id={fieldId("contact.preferredLanguage")} label={c.fields.preferredLanguage.label} error={fieldError("contact.preferredLanguage")} requiredLabel={required}>
        {(control_) => (
          <Select {...control_} {...register("contact.preferredLanguage")}>
            {LANGUAGES.map((value) => (
              <option key={value} value={value}>
                {c.preferredLanguage[value]}
              </option>
            ))}
          </Select>
        )}
      </Field>

      <RadioGroup
        id={fieldId("contact.residency.kind")}
        name="contact.residency.kind"
        legend={c.fields.residencyKind.label}
        requiredLabel={required}
        error={fieldError("contact.residency.kind")}
        options={[
          { value: "india", label: c.residencyKind.india },
          { value: "abroad", label: c.residencyKind.abroad },
        ]}
        inputProps={register("contact.residency.kind")}
      />

      {kind === "abroad" ? (
        <AbroadFields />
      ) : (
        <Field id={fieldId("contact.residency.district")} label={c.fields.district.label} hint={c.fields.district.why} error={fieldError("contact.residency.district")} requiredLabel={required}>
          {(control_) => (
            <Select {...control_} {...register("contact.residency.district")} defaultValue="">
              <option value="">{forms.common.selectPlaceholder}</option>
              {TELANGANA_DISTRICT_OPTIONS.map((district) => (
                <option key={district.id} value={district.id}>
                  {district.label}
                </option>
              ))}
            </Select>
          )}
        </Field>
      )}
    </fieldset>
  );
}
