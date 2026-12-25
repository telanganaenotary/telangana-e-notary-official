"use client";

import { AsYouType, getCountryCallingCode } from "libphonenumber-js/min";
import { useMemo, useSyncExternalStore, type ChangeEvent } from "react";
import { TextInput } from "@/components/ui/field";
import { ErrorIcon } from "@/components/ui/icons";
import { Select } from "@/components/ui/select";
import { ISO_COUNTRIES, PHONE_COUNTRIES_PRIORITY, type CountryCode } from "@/data/geo/countries";
import { errorText, fillTemplate } from "@/lib/forms/helpers";
import type { ErrorsDictionary, FormsDictionary } from "@/lib/i18n/types";

// PhoneField (docs/02 A5). A country select (India and the main NRI countries first) and a national
// number input. The value is `{ country, national }`, the shape the schema's PhoneInput takes; the
// server turns it into E.164. Typing is formatted live with libphonenumber's AsYouType (`min`
// metadata only, so the full "max" data never reaches the browser). A number pasted with "+<code>"
// switches the country to the one it belongs to. The error text names the format for the chosen country.
//
// Ids: the select is `${id}-country` and the number input is `${id}-national`, which is what
// `fieldId("contact.phone.national")` gives for id "contact-phone".

export interface PhoneValue {
  country: CountryCode;
  national: string;
}

interface PhoneFieldProps {
  /** Base id, for example `contact-phone`. */
  id: string;
  value: PhoneValue;
  onChange: (value: PhoneValue) => void;
  onBlur?: () => void;
  /** The error key from the form (an `ErrorKey`). */
  errorKey?: string;
  contact: FormsDictionary["contact"];
  phone: FormsDictionary["phone"];
  errors: ErrorsDictionary;
  /** Visible "(required)" text from the dictionary. */
  requiredLabel: string;
}

export function countryName(code: string, names: Intl.DisplayNames | null): string {
  return names?.of(code) ?? code;
}

/** Priority countries first, in the documented order, then the rest alphabetically by name. */
export function countryOptions(names: Intl.DisplayNames | null): { code: CountryCode; label: string }[] {
  const toOption = (code: CountryCode) => ({ code, label: `${countryName(code, names)} (+${getCountryCallingCode(code)})` });
  const priority = new Set<string>(PHONE_COUNTRIES_PRIORITY);
  const rest = ISO_COUNTRIES.filter((code) => !priority.has(code))
    .map(toOption)
    .toSorted((a, b) => a.label.localeCompare(b.label, "en"));
  return [...PHONE_COUNTRIES_PRIORITY.map(toOption), ...rest];
}

export function makeDisplayNames(): Intl.DisplayNames | null {
  try {
    return new Intl.DisplayNames(["en"], { type: "region" });
  } catch {
    return null;
  }
}

let cachedNames: Intl.DisplayNames | null | undefined;
const getNames = (): Intl.DisplayNames | null => (cachedNames === undefined ? (cachedNames = makeDisplayNames()) : cachedNames);
const noSubscribe = () => () => undefined;

/**
 * Country names from Intl.DisplayNames. Node and each browser ship different ICU data, so the names can
 * differ between the server HTML and the browser. The server snapshot is `null` (names fall back to
 * the ISO code), which is what hydration sees; the browser then switches to the real names.
 */
export function useDisplayNames(): Intl.DisplayNames | null {
  return useSyncExternalStore(noSubscribe, getNames, () => null);
}

/** Formats what was typed. A leading "+" is read as an international number and may change the country. */
export function formatPhoneInput(raw: string, country: CountryCode): PhoneValue {
  const formatter = new AsYouType(raw.trimStart().startsWith("+") ? undefined : country);
  const national = formatter.input(raw);
  const detected = formatter.getCountry();
  const known = detected !== undefined && ISO_COUNTRIES.includes(detected);
  return { country: known ? detected : country, national };
}

export function phoneErrorText(
  key: string,
  country: CountryCode,
  names: Intl.DisplayNames | null,
  phone: FormsDictionary["phone"],
  errors: ErrorsDictionary,
): string {
  if (key !== "errors.phone.invalid") return errorText(errors, key);
  if (country === "IN") return phone.errorIndia;
  return fillTemplate(phone.errorTemplate, { country: countryName(country, names), code: getCountryCallingCode(country) });
}

export function PhoneField({ id, value, onChange, onBlur, errorKey, contact, phone, errors, requiredLabel }: PhoneFieldProps) {
  const names = useDisplayNames();
  const options = useMemo(() => countryOptions(names), [names]);
  const error = errorKey ? phoneErrorText(errorKey, value.country, names, phone, errors) : undefined;

  function handleInput(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const raw = input.value;
    // Reformatting moves the caret to the end, so only do it while the caret is already there.
    const atEnd = input.selectionStart === null || input.selectionStart >= raw.length;
    onChange(atEnd ? formatPhoneInput(raw, value.country) : { country: value.country, national: raw });
  }

  const countryId = `${id}-country`;
  const nationalId = `${id}-national`;
  const hintId = contact.fields.phone.hint ? `${nationalId}-hint` : undefined;
  const errorId = error ? `${nationalId}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  // Layout: both labels on one row and both controls on the next, so the two boxes always line up
  // (the number has a hint and may have an error; the country has neither). On wide screens the grid
  // fills column by column (label, control | label, control); on phones it is one column in DOM order.
  // The hint and the error sit below both boxes and stay linked to the number via aria-describedby.
  return (
    <div className="flex flex-col gap-1.5">
      <div className="grid gap-x-3 gap-y-1.5 sm:grid-flow-col sm:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] sm:grid-rows-[auto_auto]">
        <label htmlFor={countryId} className="self-end font-semibold text-text">
          {contact.fields.phoneCountry.label}
        </label>
        <Select
          id={countryId}
          name={countryId}
          value={value.country}
          autoComplete="tel-country-code"
          onChange={(event) => {
            const country = ISO_COUNTRIES.find((c) => c === event.target.value);
            if (country) onChange({ country, national: value.national });
          }}
        >
          {options.map((option) => (
            <option key={option.code} value={option.code}>
              {option.label}
            </option>
          ))}
        </Select>

        <label htmlFor={nationalId} className="mt-3.5 self-end font-semibold text-text sm:mt-0">
          {contact.fields.phone.label}
          <span className="ml-1 font-normal text-text-muted">{requiredLabel}</span>
        </label>
        <TextInput
          id={nationalId}
          type="tel"
          name={nationalId}
          inputMode="tel"
          autoComplete="tel-national"
          required
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          value={value.national}
          onChange={handleInput}
          onBlur={onBlur}
        />
      </div>

      {hintId ? (
        <p id={hintId} className="text-small text-text-muted">
          {contact.fields.phone.hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="flex items-start gap-1.5 text-small font-semibold text-danger">
          <ErrorIcon className="mt-0.5 size-4 shrink-0" />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
}
