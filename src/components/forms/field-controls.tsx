"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Controller, useFormContext, useWatch } from "react-hook-form";
import { useEnquiryForm } from "@/components/forms/enquiry-form-context";
import { buttonClasses } from "@/components/ui/button";
import { Field, TextInput } from "@/components/ui/field";
import { RadioGroup } from "@/components/ui/radio-group";
import { ALL_CATALOGUE_ITEMS, getItem } from "@/data/catalogue";
import type { CatalogueKind } from "@/data/catalogue/types";
import { buildIndex, search } from "@/lib/catalogue/search";
import { fieldId, fillTemplate, type EnquiryFormValues } from "@/lib/forms/helpers";
import type { FieldCopy } from "@/lib/i18n/types";

// Controls shared by the Batch 3 field groups (docs/02 A5). Both bind to react-hook-form through
// `Controller`, because their value is not what a native input holds: a catalogue ID chosen from a
// search, and a real boolean for a yes/no question (a native radio would give "true" and "false"
// as strings, which the schema rejects).

export type DetailsPath = `details.${string}`;

/** A `(path) => label` function from a record. Used by every field group for the error summary. */
export function labelLookup(labels: Readonly<Record<string, string>>): (path: string) => string | undefined {
  return (path) => labels[path];
}

const MIN_QUERY = 2;
const MAX_SHOWN = 8;

interface PickerProps {
  /** Form path that holds the catalogue ID, for example `details.catalogueItemId`. */
  path: DetailsPath;
  /** Only items of these kinds can be chosen. Must match the kinds the schema accepts. */
  kinds: readonly CatalogueKind[];
  copy: FieldCopy;
}

interface PickerBodyProps extends PickerProps {
  value: string;
  onChange: (value: string) => void;
  onBlur: () => void;
  error: string | undefined;
}

function PickerBody({ path, kinds, copy, value, onChange, onBlur, error }: PickerBodyProps) {
  const { forms } = useEnquiryForm();
  const [query, setQuery] = useState("");
  const index = useMemo(() => buildIndex(ALL_CATALOGUE_ITEMS.filter((item) => kinds.includes(item.kind))), [kinds]);
  const results = useMemo(() => (query.trim().length >= MIN_QUERY ? search(index, query) : []), [index, query]);
  const shown = results.slice(0, MAX_SHOWN);
  const selected = value ? getItem(value) : undefined;

  // Focus follows a choice made by the person, never the first render.
  const box = useRef<HTMLDivElement>(null);
  const moveFocus = useRef(false);
  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    box.current?.querySelector<HTMLElement>(selected ? "button" : "input")?.focus();
  }, [selected]);

  const id = fieldId(path);

  if (selected) {
    return (
      <div ref={box} className="flex flex-col gap-1.5">
        <span className="font-semibold text-text">{copy.label}</span>
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-control border border-border-control bg-surface-alt p-3">
          <p>
            <span className="sr-only">{forms.picker.selectedLabel}: </span>
            {selected.title}
          </p>
          <button
            type="button"
            className={buttonClasses("secondary")}
            onClick={() => {
              moveFocus.current = true;
              onChange("");
            }}
          >
            {forms.picker.change}
          </button>
        </div>
      </div>
    );
  }

  const status = query.trim().length >= MIN_QUERY ? (results.length === 0 ? forms.picker.noResults : fillTemplate(forms.picker.countTemplate, { count: results.length })) : "";

  return (
    <div ref={box} className="flex flex-col gap-2">
      <Field id={id} label={copy.label} hint={copy.hint} error={error}>
        {(control) => (
          <TextInput
            {...control}
            type="search"
            value={query}
            autoComplete="off"
            enterKeyHint="search"
            onBlur={onBlur}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") event.preventDefault(); // Enter must not send the form
            }}
          />
        )}
      </Field>
      <p aria-live="polite" className="min-h-6 text-small font-semibold text-text-secondary">
        {status}
      </p>
      {shown.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {shown.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                className="min-h-11 w-full rounded-control border border-border-subtle bg-white px-3 py-2 text-left hover:bg-surface-alt"
                onClick={() => {
                  moveFocus.current = true;
                  setQuery("");
                  onChange(item.id);
                }}
              >
                {item.title}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

/** Search the catalogue and pick one title. The value is the catalogue item ID, or absent. */
export function CataloguePicker(props: PickerProps) {
  const { control } = useFormContext<EnquiryFormValues>();
  const { fieldError } = useEnquiryForm();
  return (
    <Controller
      control={control}
      name={props.path}
      render={({ field }) => (
        <PickerBody
          {...props}
          value={typeof field.value === "string" ? field.value : ""}
          onChange={field.onChange}
          onBlur={field.onBlur}
          error={fieldError(props.path)}
        />
      )}
    />
  );
}

interface YesNoProps {
  path: DetailsPath;
  copy: FieldCopy;
  required?: boolean;
}

/** A yes/no question whose value is a real boolean. Nothing is pre-selected. */
export function YesNoField({ path, copy, required = true }: YesNoProps) {
  const { control } = useFormContext<EnquiryFormValues>();
  const { forms, fieldError } = useEnquiryForm();
  return (
    <Controller
      control={control}
      name={path}
      render={({ field }) => (
        <RadioGroup
          id={fieldId(path)}
          name={fieldId(path)}
          legend={copy.label}
          hint={copy.hint}
          {...(required ? { requiredLabel: `(${forms.common.requiredMark})` } : {})}
          error={fieldError(path)}
          value={field.value === true ? "yes" : field.value === false ? "no" : ""}
          options={[
            { value: "yes", label: forms.common.yes },
            { value: "no", label: forms.common.no },
          ]}
          inputProps={{
            onChange: (event) => field.onChange(event.target.value === "yes"),
            onBlur: field.onBlur,
          }}
        />
      )}
    />
  );
}

/**
 * The advocate services require `details.bciAcknowledged: true` (docs/05 2.4). The person accepts the
 * gate before the form exists, so the value is not asked again: it is registered as `true` here, and
 * the schema still refuses a submission without it.
 */
export function BciAcknowledgedField() {
  const { control } = useFormContext<EnquiryFormValues>();
  return <Controller control={control} name="details.bciAcknowledged" defaultValue={true} render={() => <></>} />;
}

/**
 * The current value of a watched field as a string, or `fallback` while it is not set. The form's value
 * type is open (`Record<string, unknown>`), so a typed `useWatch` on a deep path does not fit; this reads it as text.
 */
export function useWatched(name: string, fallback: string): string {
  const { control } = useFormContext<EnquiryFormValues>();
  const value: unknown = useWatch({ control, name: name as never });
  return typeof value === "string" ? value : fallback;
}
