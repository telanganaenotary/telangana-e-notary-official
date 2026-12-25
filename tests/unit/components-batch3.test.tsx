// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { act, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { FormProvider, useForm, useFormContext, type UseFormReturn } from 'react-hook-form';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AdvocateNoticeFields, advocateNoticeFieldLabel, NoticeParties } from '@/components/forms/advocate-notice-fields';
import { AffidavitFields, affidavitFieldLabel } from '@/components/forms/affidavit-fields';
import { ContactFields, CONTACT_DEFAULTS } from '@/components/forms/contact-fields';
import { DeliveryField, deliveryFieldLabels } from '@/components/forms/delivery-field';
import { DraftingFields, draftingFieldLabel } from '@/components/forms/drafting-fields';
import { DraftingParties, defaultParties, partyFieldLabel, partyHeading } from '@/components/forms/drafting-parties';
import { ApplicantFields, applicantFieldLabels } from '@/components/forms/applicant-fields';
import { EBondStepper, eBondFieldLabel } from '@/components/forms/e-bond/e-bond-stepper';
import { PurchaseStep } from '@/components/forms/e-bond/purchase-step';
import { buildReviewSections, ReviewStep } from '@/components/forms/e-bond/review-step';
import { StampStep, stampValueFigure, stampValueOf, stampValueText } from '@/components/forms/e-bond/stamp-step';
import { EnquiryForm } from '@/components/forms/enquiry-form';
import { EnquiryFormContext } from '@/components/forms/enquiry-form-context';
import { HireAdvocateFields, hireAdvocateFieldLabel } from '@/components/forms/hire-advocate-fields';
import { LegalSuggestionFields, legalSuggestionFieldLabel } from '@/components/forms/legal-suggestion-fields';
import { MeeSevaFields, meesevaFieldLabel } from '@/components/forms/meeseva-fields';
import { istDate, NotariseFields, notariseFieldLabel } from '@/components/forms/notarise-fields';
import { correctionFieldsFor, PanCardFields, panCardFieldLabel } from '@/components/forms/pan-card-fields';
import {
  defaultDetailsFor,
  isAdvocateService,
  itemFromSearch,
  itemKindsFor,
  ServiceForm,
  type ServiceFormProps,
} from '@/components/forms/service-form';
import { PLACEHOLDER_MIN_HEIGHT_REM, ServiceFormLoader } from '@/components/forms/service-form-loader';
import { errors } from '@/content/en/errors';
import { forms } from '@/content/en/forms';
import { meeseva } from '@/content/en/meeseva';
import { servicesStatic } from '@/content/en/services-static';
import { ALL_CATALOGUE_ITEMS } from '@/data/catalogue';
import { MEESEVA_DEPARTMENTS } from '@/data/meeseva/departments';
import { DENOMINATIONS } from '@/data/stamp/denominations';
import { DELIVERY_METHODS, EnquiryRequest } from '@/lib/domain/enquiry/schema';
import { ADVOCATE_SERVICES, SERVICE_KEYS, type ServiceKey } from '@/lib/domain/services/keys';
import type { EnquiryFormValues } from '@/lib/forms/helpers';
import { DETAILS, envelope, eBondDetails, type Json } from './helpers/enquiry-fixtures';

const track = vi.hoisted(() => vi.fn());
vi.mock('@/lib/analytics/track', () => ({ track }));

const html = renderToStaticMarkup;
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

// ---------------------------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------------------------

/** Static markup of a field group inside a form context, with `details` defaults and contact overrides. */
function Harness({ children, details, contact, service = 'affidavit' }: { children: ReactNode; details?: Json; contact?: Json; service?: ServiceKey }) {
  const methods = useForm({ defaultValues: { contact: { ...CONTACT_DEFAULTS, ...contact }, consent: {}, details: details ?? {} } });
  return (
    <EnquiryFormContext.Provider value={{ service, forms, errors, submitting: false }}>
      <FormProvider {...methods}>{children}</FormProvider>
    </EnquiryFormContext.Provider>
  );
}

const staticFields = (node: ReactNode, details?: Json, contact?: Json): string => html(<Harness {...(details ? { details } : {})} {...(contact ? { contact } : {})}>{node}</Harness>);

type Api = UseFormReturn<EnquiryFormValues>;

function Probe({ onApi }: { onApi: (api: Api) => void }) {
  const api = useFormContext<EnquiryFormValues>();
  onApi(api);
  return null;
}

const mounted: { unmount: () => void }[] = [];

function mount(node: ReactNode): { el: HTMLElement; unmount: () => void } {
  const el = document.createElement('div');
  document.body.append(el);
  const root = createRoot(el);
  act(() => root.render(node));
  const view = {
    el,
    unmount: () => {
      act(() => root.unmount());
      el.remove();
    },
  };
  mounted.push(view);
  return view;
}

/** The services that start with the applicant details, as ServiceForm sets them (client request 2026-12). */
const APPLICANT_SERVICES: readonly ServiceKey[] = ['e-bond-paper', 'notarise-now', 'document-drafting', 'affidavit', 'meeseva-application', 'pan-card'];

/** Applicant labels come from EnquiryForm for those services; a field group's own labels cover the rest. */
const withApplicantLabels = (label: (path: string) => string | undefined) => (path: string) => applicantFieldLabels(forms)[path] ?? label(path);

/** The services that end with "How do you want to get this?", as ServiceForm sets them (client request 2026-12). */
const DELIVERY_SERVICES: readonly ServiceKey[] = ['e-bond-paper', 'notarise-now', 'document-drafting', 'affidavit', 'meeseva-application', 'advocate-notice', 'pan-card'];

/** The delivery label comes from EnquiryForm for those services, like the applicant labels. */
const withDeliveryLabel = (label: (path: string) => string | undefined) => (path: string) => deliveryFieldLabels(forms)[path] ?? label(path);

/** A live EnquiryForm for `service` with its field group and a probe that exposes react-hook-form. */
function mountForm(service: ServiceKey, fields: ReactNode, options: { stepped?: boolean; details?: Json } = {}) {
  const box: { api?: Api } = {};
  const view = mount(
    <EnquiryForm
      service={service}
      forms={forms}
      errors={errors}
      defaultDetails={options.details ?? defaultDetailsFor(service)}
      applicant={APPLICANT_SERVICES.includes(service)}
      delivery={DELIVERY_SERVICES.includes(service)}
      {...(options.stepped ? { stepped: true } : {})}
    >
      <Probe onApi={(api) => (box.api = api)} />
      {fields}
    </EnquiryForm>,
  );
  return { ...view, api: () => box.api as Api };
}

const byId = <T extends HTMLElement = HTMLElement>(id: string): T => {
  const node = document.getElementById(id);
  if (!node) throw new Error(`no element #${id}`);
  return node as T;
};

/** Sets a text input, textarea or select the way a person does, so React's onChange fires. */
function setField(id: string, value: string): void {
  const node = byId<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(id);
  const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(node), 'value')?.set;
  act(() => {
    setter?.call(node, value);
    node.dispatchEvent(new Event(node instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true }));
  });
}

/** Clicks the radio or checkbox inside `#groupId` whose value is `value`. */
function choose(name: string, value: string): void {
  const input = document.querySelector<HTMLInputElement>(`input[name="${name}"][value="${value}"]`);
  if (!input) throw new Error(`no input ${name}=${value}`);
  act(() => input.click());
}

async function press(label: string, scope: ParentNode = document): Promise<void> {
  const button = [...scope.querySelectorAll('button')].find((b) => b.textContent?.trim() === label);
  if (!button) throw new Error(`no button "${label}"`);
  await act(async () => {
    button.click();
  });
}

const frame = () => act(async () => void (await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))));

const stepSection = (n: number) => document.querySelector<HTMLElement>(`[data-ebond-step="${n}"]`) as HTMLElement;

Element.prototype.scrollIntoView = vi.fn(); // jsdom does not implement it

beforeEach(() => {
  track.mockClear();
  window.history.replaceState({}, '', '/');
});

afterEach(() => {
  for (const view of mounted.splice(0)) view.unmount();
  document.body.innerHTML = '';
});

// ---------------------------------------------------------------------------------------------
// e-Bond steps (T8.40 to T8.43)
// ---------------------------------------------------------------------------------------------

describe('PurchaseStep (T8.40)', () => {
  it('shows the three choices and no branch fields for "self"', () => {
    const out = staticFields(<PurchaseStep />, { purchaseFor: { kind: 'self' } });
    expect(out).toContain(forms.eBond.fields.purchaseFor.label);
    for (const label of Object.values(forms.eBond.purchaseFor)) expect(out).toContain(label);
    expect(out).not.toContain('id="details-purchaseFor-whomName"');
    expect(out).not.toContain('id="details-purchaseFor-organisationName"');
  });

  it('shows only the fields of the chosen branch', () => {
    const another = staticFields(<PurchaseStep />, { purchaseFor: { kind: 'another_individual' } });
    expect(another).toContain('id="details-purchaseFor-whomName"');
    expect(another).toContain('id="details-purchaseFor-whomAddress"');
    expect(another).not.toContain('organisationName');

    const org = staticFields(<PurchaseStep />, { purchaseFor: { kind: 'organisation' } });
    for (const key of ['organisationName', 'representativeName', 'representativeDesignation', 'organisationAddress']) {
      expect(org).toContain(`id="details-purchaseFor-${key}"`);
    }
    expect(org).not.toContain('whomName');
  });

  it('drops the other branch from the form values when the choice changes (shouldUnregister)', () => {
    const form = mountForm('e-bond-paper', <PurchaseStep />, { stepped: true });
    choose('details.purchaseFor.kind', 'organisation');
    setField('details-purchaseFor-organisationName', 'Shree Traders');
    expect(form.api().getValues('details.purchaseFor')).toMatchObject({ kind: 'organisation', organisationName: 'Shree Traders' });
    choose('details.purchaseFor.kind', 'self');
    expect(form.api().getValues('details.purchaseFor')).toEqual({ kind: 'self' });
    choose('details.purchaseFor.kind', 'another_individual');
    expect(Object.keys(form.api().getValues('details.purchaseFor') as object).sort()).toEqual(['kind', 'whomAddress', 'whomName']);
  });
});

describe('ApplicantFields (client request 2026-12: applicant details first)', () => {
  const out = staticFields(<ApplicantFields />);

  it('asks full name, relation and relative, gender and the address, in that order, all required', () => {
    const order = ['contact-fullName', 'details-applicant-relation', 'details-applicant-relativeName', 'details-applicant-gender', 'details-applicant-address'];
    const positions = order.map((id) => out.indexOf(`id="${id}"`));
    for (const position of positions) expect(position).toBeGreaterThanOrEqual(0);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
    for (const id of order) expect(out).toMatch(new RegExp(`id="${id}"[^>]*required|required[^>]*id="${id}"`));
    expect(out).toContain(forms.applicant.heading);
  });

  it('uses dropdowns for relation and gender, and one text box for the address', () => {
    const relation = /<select[^>]*id="details-applicant-relation"[^>]*>(.*?)<\/select>/s.exec(out)?.[1] ?? '';
    for (const label of ['S/o', 'D/o', 'W/o', 'H/o', 'C/o']) expect(relation).toContain(`>${label}<`);
    const gender = /<select[^>]*id="details-applicant-gender"[^>]*>(.*?)<\/select>/s.exec(out)?.[1] ?? '';
    for (const label of ['Male', 'Female', 'Other']) expect(gender).toContain(`>${label}<`);
    expect(out).toMatch(/<textarea[^>]*id="details-applicant-address"/);
    expect(out).toMatch(/autoComplete="street-address"/i);
    expect(out).not.toContain('details-applicant-address-pin');
  });

  it('comes first on the six services and is absent from the advocate services', () => {
    const withApplicant: ServiceKey[] = ['notarise-now', 'document-drafting', 'affidavit', 'meeseva-application', 'pan-card'];
    for (const service of withApplicant) {
      mount(<ServiceForm {...serviceFormProps(service)} />);
      const ids = [...document.querySelectorAll('input, select, textarea')].map((node) => node.id).filter(Boolean);
      expect(ids[0], service).toBe('contact-fullName');
      expect(ids.slice(1, 5), service).toEqual(['details-applicant-relation', 'details-applicant-relativeName', 'details-applicant-gender', 'details-applicant-address']);
      expect(document.querySelectorAll('#contact-fullName'), service).toHaveLength(1);
      for (const view of mounted.splice(0)) view.unmount();
    }
  });
});

describe('stampValueOf and StampStep (T8.42)', () => {
  it('is face value x quantity for a preset', () => {
    expect(stampValueOf({ kind: 'preset', id: 'inr-100' }, 3)).toEqual({ kind: 'amount', faceValueInr: 100, quantity: 3, totalInr: 300 });
    expect(stampValueOf({ kind: 'preset', id: 'inr-1000' }, 10)).toMatchObject({ totalInr: 10_000 });
  });

  it('is amount x quantity for "other"', () => {
    expect(stampValueOf({ kind: 'other', amountInr: 250 }, 2)).toEqual({ kind: 'amount', faceValueInr: 250, quantity: 2, totalInr: 500 });
  });

  it('is guidance only for "help me decide", with or without a quantity', () => {
    expect(stampValueOf({ kind: 'help_me_decide' }, undefined)).toEqual({ kind: 'help_me_decide' });
    expect(stampValueOf({ kind: 'help_me_decide' }, 4)).toEqual({ kind: 'help_me_decide' });
  });

  it('shows nothing for an incomplete or out-of-range entry', () => {
    expect(stampValueOf(undefined, 2)).toBeNull();
    expect(stampValueOf({ kind: 'preset' }, 2)).toBeNull();
    expect(stampValueOf({ kind: 'preset', id: 'inr-9999' }, 2)).toBeNull();
    expect(stampValueOf({ kind: 'preset', id: 'inr-100' }, Number.NaN)).toBeNull();
    expect(stampValueOf({ kind: 'preset', id: 'inr-100' }, 0)).toBeNull();
    expect(stampValueOf({ kind: 'preset', id: 'inr-100' }, 10_000)).toBeNull();
    expect(stampValueOf({ kind: 'preset', id: 'inr-100' }, 1.5)).toBeNull();
    expect(stampValueOf({ kind: 'other', amountInr: 9 }, 1)).toBeNull();
    expect(stampValueOf({ kind: 'other', amountInr: 1_001 }, 1)).toBeNull();
    expect(stampValueOf({ kind: 'other', amountInr: 1_000 }, 1)).toEqual({ kind: 'amount', faceValueInr: 1_000, quantity: 1, totalInr: 1_000 });
    expect(stampValueOf({ kind: 'other', amountInr: Number.NaN }, 1)).toBeNull();
    expect(stampValueOf({ kind: 'other' }, 1)).toBeNull();
    expect(stampValueOf({ kind: 'surprise' }, 1)).toBeNull();
  });

  it('words the value with the dictionary template and shows the working', () => {
    const value = stampValueOf({ kind: 'preset', id: 'inr-100' }, 20 > 10 ? 10 : 1);
    if (value?.kind !== 'amount') throw new Error('expected an amount');
    expect(stampValueText(forms, value)).toBe('Government stamp value: Rs. 1,000 for 10 stamp paper(s). (\u20B9100 \u00D7 10)');
    expect(stampValueFigure(value)).toBe('Rs. 1,000 (\u20B9100 \u00D7 10)');
    expect(stampValueText(forms, { kind: 'help_me_decide' })).toBe(forms.eBond.helpMeDecideNote);
  });

  it('branch "preset": the six confirmed denominations, no amount box', () => {
    const out = staticFields(<StampStep />, { stamp: { denomination: { kind: 'preset' } } });
    const select = /<select[^>]*id="details-stamp-denomination-id"[^>]*>(.*?)<\/select>/s.exec(out)?.[1] ?? '';
    expect(select.match(/<option/g)).toHaveLength(7);
    expect(DENOMINATIONS.map((d) => d.label)).toEqual(['\u20B910', '\u20B920', '\u20B950', '\u20B9100', '\u20B9500', '\u20B91,000']);
    for (const d of DENOMINATIONS) expect(select).toContain(`>${d.label}<`);
    expect(out).not.toContain('details-stamp-denomination-amountInr');
    expect(out).not.toContain(forms.eBond.helpMeDecideNote);
  });

  it('branch "other": a numeric amount box, no preset list', () => {
    const out = staticFields(<StampStep />, { stamp: { denomination: { kind: 'other' } } });
    const input = /<input[^>]*id="details-stamp-denomination-amountInr"[^>]*>/.exec(out)?.[0] ?? '';
    expect(input).toMatch(/inputMode="numeric"/i);
    expect(out).toContain(forms.eBond.fields.otherAmount.hint);
    expect(out).not.toContain('details-stamp-denomination-id');
  });

  it('branch "help_me_decide": no amount input, callback guidance instead', () => {
    const out = staticFields(<StampStep />, { stamp: { denomination: { kind: 'help_me_decide' } } });
    expect(out).not.toContain('details-stamp-denomination-amountInr');
    expect(out).not.toContain('details-stamp-denomination-id');
    expect(out).toContain(forms.eBond.helpMeDecideNote);
  });

  it('keeps the category, quantity, document, purpose and place fields in every branch', () => {
    const out = staticFields(<StampStep />, { stamp: { denomination: { kind: 'help_me_decide' } } });
    for (const id of ['category', 'quantity', 'documentType-label', 'purpose', 'placeOfUse-state', 'placeOfUse-district']) {
      expect(out).toContain(`id="details-stamp-${id}"`);
    }
    expect(out).toContain('Non-Judicial Stamp');
    expect(out).toContain('Special Adhesive Stamp');
  });

  it('no longer asks how to deliver the stamp paper: that is the last question of the form', () => {
    const out = staticFields(<StampStep />, {});
    expect(out).not.toContain('details-collection');
    expect(out).not.toContain('details-delivery');
    expect(out).not.toContain('collect it at the office');
  });
  it('shows the live government value as the person types, and drops the unused branch keys', () => {
    const form = mountForm('e-bond-paper', <StampStep />, { stepped: true });
    setField('details-stamp-denomination-id', 'inr-100');
    setField('details-stamp-quantity', '3');
    expect(document.body.textContent).toContain('Government stamp value: Rs. 300 for 3 stamp paper(s).');

    choose('details.stamp.denomination.kind', 'other');
    setField('details-stamp-denomination-amountInr', '250');
    expect(document.body.textContent).toContain('Rs. 750 for 3 stamp paper(s).');
    expect(form.api().getValues('details.stamp.denomination')).toEqual({ kind: 'other', amountInr: 250 });

    choose('details.stamp.denomination.kind', 'help_me_decide');
    expect(form.api().getValues('details.stamp.denomination')).toEqual({ kind: 'help_me_decide' });
    expect(document.body.textContent).toContain(forms.eBond.helpMeDecideNote);

    choose('details.stamp.denomination.kind', 'preset');
    expect(form.api().getValues('details.stamp.denomination')).toEqual({ kind: 'preset', id: '' });
  });

  it('unlinks the catalogue ID when the document text is edited away from the catalogue title', () => {
    const item = ALL_CATALOGUE_ITEMS[0]!;
    const details = defaultDetailsFor('e-bond-paper', item);
    const form = mountForm('e-bond-paper', <StampStep />, { stepped: true, details });
    expect(form.api().getValues('details.stamp.documentType.catalogueId')).toBe(item.id);
    expect(byId<HTMLInputElement>('details-stamp-documentType-label').value).toBe(item.title.slice(0, 80));
    setField('details-stamp-documentType-label', 'Something else entirely');
    expect(form.api().getValues('details.stamp.documentType.catalogueId')).toBe('');
  });
});

describe('ReviewStep (T8.43)', () => {
  const details = eBondDetails();

  it('lists every entered value, grouped like the steps', () => {
    const sections = buildReviewSections(forms, details);
    expect(sections.map((s) => s.heading)).toEqual([forms.eBond.steps[0], forms.eBond.steps[1], forms.eBond.steps[2]]);
    expect(forms.eBond.steps[0]).toBe(forms.applicant.heading);
    const named = buildReviewSections(forms, details, 'Asha Rao');
    expect(named[0]!.rows[0]).toEqual({ label: forms.contact.fields.fullName.label, value: 'Asha Rao' });
    const flat = Object.fromEntries(sections.flatMap((s) => s.rows.map((r) => [r.label, r.value])));
    expect(flat[forms.eBond.fields.purchaseFor.label]).toBe('Self');
    expect(flat[forms.applicant.fields.relation.label]).toBe('W/o');
    expect(flat[forms.applicant.fields.gender.label]).toBe('Female');
    expect(flat[forms.applicant.fields.address.label]).toBe('12-3-45 Main Road, Sirpur Kagaznagar, Komaram Bheem Asifabad, Telangana 504296');
    expect(flat[forms.eBond.fields.denomination.label]).toBe('\u20B9100');
    expect(flat[forms.eBond.stampValueLabel]).toBe('Rs. 200 (\u20B9100 \u00D7 2)');
    expect(flat[forms.delivery.label]).toBeUndefined();
  });

  it('covers the other branches and says "Not provided" for blanks', () => {
    const org = buildReviewSections(forms, { purchaseFor: { kind: 'organisation', organisationName: 'Shree Traders' } })[1]!.rows;
    expect(org.map((r) => r.label)).toContain(forms.eBond.fields.representativeDesignation.label);
    expect(org.find((r) => r.label === forms.eBond.fields.organisationName.label)?.value).toBe('Shree Traders');
    expect(org.find((r) => r.label === forms.eBond.fields.representativeName.label)?.value).toBe(forms.eBond.notProvided);

    const other = buildReviewSections(forms, eBondDetails({ denomination: { kind: 'other', amountInr: 250 } }))[2]!.rows;
    expect(other.find((r) => r.label === forms.eBond.fields.denomination.label)?.value).toBe(`${forms.eBond.denominationKind.other}: \u20B9250`);
    expect(other.find((r) => r.label === forms.eBond.stampValueLabel)?.value).toBe('Rs. 500 (\u20B9250 \u00D7 2)');

    const help = buildReviewSections(forms, eBondDetails({ denomination: { kind: 'help_me_decide' } }))[2]!.rows;
    expect(help.find((r) => r.label === forms.eBond.stampValueLabel)?.value).toBe(forms.eBond.helpMeDecideNote);

    const empty = buildReviewSections(forms, undefined).flatMap((s) => s.rows);
    expect(empty.every((r) => r.value === forms.eBond.notProvided)).toBe(true);
  });

  it('always renders the required declaration checkbox, and the review only while active', () => {
    const declaration = servicesStatic.eBondDeclaration;
    const inactive = staticFields(<ReviewStep active={false} declaration={declaration} />, details);
    expect(inactive).toContain('id="details-declarationAccepted"');
    expect(inactive).toContain(`(${forms.common.requiredMark})`);
    expect(inactive).not.toContain('<dl');
    const active = staticFields(<ReviewStep active declaration={declaration} />, details);
    expect(active).toContain('<dl');
    expect(active).toContain(forms.eBond.reviewIntro);
  });

  it('uses the docs/05 2.5 declaration text', () => {
    expect(servicesStatic.eBondDeclaration).toContain('I confirm that the information I have provided is true and correct');
  });
});

// ---------------------------------------------------------------------------------------------
// e-Bond stepper (T8.44)
// ---------------------------------------------------------------------------------------------

describe('EBondStepper (T8.44)', () => {
  const stepper = () => <EBondStepper declaration={servicesStatic.eBondDeclaration} />;

  it('renders all five steps, with steps 2 to 5 hidden and all of their fields still in the DOM', () => {
    const out = html(
      <EnquiryForm service="e-bond-paper" forms={forms} errors={errors} stepped defaultDetails={defaultDetailsFor('e-bond-paper')}>
        {stepper()}
      </EnquiryForm>,
    );
    for (let n = 1; n <= 5; n += 1) expect(out).toContain(`data-ebond-step="${n}"`);
    expect(out).toMatch(/data-ebond-step="1"(?![^>]*hidden)/);
    for (let n = 2; n <= 5; n += 1) expect(out).toMatch(new RegExp(`<section[^>]*data-ebond-step="${n}"[^>]*hidden=""`));
    // an inactive step is hidden, never unmounted
    for (const id of ['details-applicant-relativeName', 'details-stamp-purpose', 'details-declarationAccepted']) expect(out).toContain(`id="${id}"`);
    expect(out).toContain('Step 1 of 5');
    expect(out).toContain('aria-current="step"');
    for (const name of forms.eBond.steps) expect(out).toContain(name);
    // contact, consent and submit come after the steps, hidden until the last step
    expect(out).toMatch(/<div hidden="" class="flex flex-col gap-8">/);
    expect(out.indexOf('data-ebond-step="1"')).toBeLessThan(out.indexOf(forms.contact.heading));
  });

  it('never conditionally renders a step: visibility is the hidden attribute only', () => {
    const source = readFileSync(join(process.cwd(), 'src/components/forms/e-bond/e-bond-stepper.tsx'), 'utf8');
    expect(source).toContain('hidden={step !== n}');
    expect(source).not.toMatch(/\{step === \d+ \? <\w+Step/);
  });

  /** Fills step 1 (applicant details) with valid values. */
  function fillApplicant(): void {
    setField('contact-fullName', 'Asha Rao');
    setField('details-applicant-relation', 'wife_of');
    setField('details-applicant-relativeName', 'Ravi Rao');
    setField('details-applicant-gender', 'female');
    setField('details-applicant-address', '12-3-45 Main Road, Sirpur Kagaznagar, Telangana 504296');
  }

  it('moves focus to the new step heading, validates a step before leaving it, and never loses data on Back', async () => {
    const form = mountForm('e-bond-paper', stepper(), { stepped: true });
    expect(stepSection(1).hidden).toBe(false);
    expect(stepSection(2).hidden).toBe(true);

    // step 1 (applicant details) is empty: Next stays here, shows errors and focuses the first invalid control
    await press(forms.common.next, stepSection(1));
    await frame();
    expect(stepSection(1).hidden).toBe(false);
    expect(stepSection(1).querySelector('[role="alert"]')?.textContent).toBe(forms.common.errorSummaryHeading);
    expect(document.activeElement).toBe(byId('contact-fullName'));
    expect(stepSection(2).hidden).toBe(true);

    fillApplicant();
    await press(forms.common.next, stepSection(1));
    expect(stepSection(1).hidden).toBe(true);
    expect(stepSection(2).hidden).toBe(false);
    expect(document.activeElement).toBe(byId('ebond-step-2-heading'));
    expect(stepSection(2).textContent).toContain('Step 2 of 5');

    // Back and Next again: what was typed is still there, in the DOM and in the form
    await press(forms.common.back, stepSection(2));
    expect(stepSection(1).hidden).toBe(false);
    expect(document.activeElement).toBe(byId('ebond-step-1-heading'));
    expect(byId<HTMLInputElement>('details-applicant-relativeName').value).toBe('Ravi Rao');
    expect(form.api().getValues('details.applicant.relativeName')).toBe('Ravi Rao');
    expect(form.api().getValues('contact.fullName')).toBe('Asha Rao');
    await press(forms.common.next, stepSection(1));
    expect(stepSection(2).hidden).toBe(false);
  });

  it('walks all five steps: Review needs the declaration, and the contact block appears only on step 5', async () => {
    const form = mountForm('e-bond-paper', stepper(), { stepped: true });
    const shell = () => document.querySelector<HTMLElement>('form > div[hidden], form > div.flex.flex-col.gap-8:last-child') as HTMLElement;
    const contactHidden = () => byId('contact-phone-national').closest('div[class*="gap-8"]')?.hasAttribute('hidden');
    expect(contactHidden()).toBe(true);
    expect(shell()).toBeDefined();
    // The name is asked once, in step 1; the contact block in step 5 has no name field.
    expect(document.querySelectorAll('#contact-fullName')).toHaveLength(1);
    expect(stepSection(1).contains(byId('contact-fullName'))).toBe(true);

    fillApplicant();
    await press(forms.common.next, stepSection(1));
    await press(forms.common.next, stepSection(2)); // "self" is valid
    expect(stepSection(3).hidden).toBe(false);

    setField('details-stamp-category', 'non-judicial');
    setField('details-stamp-denomination-id', 'inr-100');
    setField('details-stamp-quantity', '2');
    setField('details-stamp-documentType-label', 'Rental agreement');
    setField('details-stamp-purpose', 'Rental agreement for a shop in Sirpur Kagaznagar');
    setField('details-stamp-placeOfUse-district', 'Komaram Bheem Asifabad');
    await press(forms.common.review, stepSection(3));
    expect(stepSection(4).hidden).toBe(false);
    expect(stepSection(4).textContent).toContain('Rs. 200 (\u20B9100 \u00D7 2)');
    expect(stepSection(4).textContent).toContain('Ravi Rao');
    expect(stepSection(4).textContent).toContain('Asha Rao');

    // the declaration is required before the last step
    await press(forms.common.next, stepSection(4));
    expect(stepSection(4).hidden).toBe(false);
    expect(byId('details-declarationAccepted-error').textContent).toBe(errors['errors.declaration.required']);
    act(() => byId<HTMLInputElement>('details-declarationAccepted').click());
    await press(forms.common.next, stepSection(4));
    expect(stepSection(5).hidden).toBe(false);
    expect(contactHidden()).toBe(false);
    expect(document.activeElement).toBe(byId('ebond-step-5-heading'));
    expect(form.api().getValues('details.declarationAccepted')).toBe(true);

    // "How do you want to get this?" is in the last step, after the contact block and before consent
    const delivery = byId('details-delivery');
    expect(delivery.closest('[data-ebond-step]')).toBeNull();
    expect(delivery.closest('div[class*="gap-8"]')?.hasAttribute('hidden')).toBe(false);
    expect(byId('contact-phone-national').compareDocumentPosition(delivery) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(delivery.compareDocumentPosition(byId('consent-privacyNotice')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    choose('details.delivery', 'soft_copy_only');
    expect(form.api().getValues('details.delivery')).toBe('soft_copy_only');

    // Back from the last step hides the contact block again
    await press(forms.common.back, stepSection(5));
    expect(contactHidden()).toBe(true);
  });

  it('Enter in a field goes to the next step instead of sending the form', async () => {
    mountForm('e-bond-paper', stepper(), { stepped: true });
    const submit = vi.fn((event: Event) => event.preventDefault());
    document.querySelector('form')?.addEventListener('submit', submit);
    fillApplicant();
    const input = byId<HTMLInputElement>('contact-fullName');
    await act(async () => {
      const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
      input.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(true);
    });
    expect(submit).not.toHaveBeenCalled();
    expect(stepSection(2).hidden).toBe(false);
  });

  it('opens the step that owns a field when an error-summary link points at it', async () => {
    mountForm('e-bond-paper', stepper(), { stepped: true });
    expect(stepSection(1).hidden).toBe(false);
    const link = document.createElement('a');
    link.href = '#details-stamp-purpose';
    document.body.append(link);
    await act(async () => {
      link.click();
    });
    await frame();
    expect(stepSection(3).hidden).toBe(false);
    expect(stepSection(1).hidden).toBe(true);
  });

  it('starts again at step 1 after "new request"', () => {
    const source = readFileSync(join(process.cwd(), 'src/components/forms/enquiry-form.tsx'), 'utf8');
    expect(source).toContain('<Fragment key={epoch}>{children}</Fragment>');
    expect(source).toContain('setShellHidden(stepped)');
  });

  it('names every e-Bond details field for the error summary, in every branch', () => {
    const label = withDeliveryLabel(eBondFieldLabel(forms));
    const paths = [
      ...leafPaths('details', eBondDetails()),
      ...leafPaths('details', eBondDetails({ denomination: { kind: 'other', amountInr: 250 } })),
      ...leafPaths('details', eBondDetails({ denomination: { kind: 'help_me_decide' } })),
      ...leafPaths('details', { ...eBondDetails(), purchaseFor: { kind: 'another_individual', whomName: 'a', whomAddress: 'b' } }),
      ...leafPaths('details', { ...eBondDetails(), purchaseFor: { kind: 'organisation', organisationName: 'a', representativeName: 'b', representativeDesignation: 'c', organisationAddress: 'd' } }),
      'details.stamp.documentType.catalogueId',
      'details.purchaseFor',
      'details.applicant',
      'details.stamp',
    ];
    for (const path of paths) expect(label(path), path).toBeTruthy();
  });
});

/** Dotted paths of every leaf of `value` (arrays and primitives are leaves). */
function leafPaths(prefix: string, value: unknown): string[] {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return [prefix];
  return Object.entries(value).flatMap(([key, entry]) => leafPaths(`${prefix}.${key}`, entry));
}

// ---------------------------------------------------------------------------------------------
// Notarise, drafting, affidavit (T8.45 to T8.47)
// ---------------------------------------------------------------------------------------------

describe('DeliveryField (client request 2026-12: "How do you want to get this?")', () => {
  it('offers the two options in order, with the hint and none pre-selected', () => {
    const out = staticFields(<DeliveryField />, {});
    expect(out).toContain(forms.delivery.label);
    expect(out).toContain(forms.delivery.hint);
    expect(forms.delivery.options.soft_copy_and_doorstep).toBe('Soft copy + Doorstep delivery (India Post, delivery charges extra)');
    expect(forms.delivery.options.soft_copy_only).toBe('Only soft copy');
    const positions = DELIVERY_METHODS.map((option) => out.indexOf(forms.delivery.options[option]));
    expect(positions.every((p) => p > 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
    expect(out.match(/name="details.delivery"[^>]*checked/g)).toBeNull();
  });

  it('reports a missing choice as required, under its own label', async () => {
    mountForm('affidavit', <AffidavitFields />);
    await act(async () => {
      document.querySelector('form')?.requestSubmit();
    });
    expect(byId('details-delivery-error').textContent).toBe(errors['errors.field.required']);
    const link = document.querySelector<HTMLAnchorElement>('a[href="#details-delivery"]');
    expect(link?.textContent).toContain(forms.delivery.label);
  });
});

describe('ContactFields optional email (Phase 9 hygiene)', () => {
  it('shows the optional mark without making the email input required', () => {
    mountForm('affidavit', <ContactFields />);
    const email = byId<HTMLInputElement>('contact-email');
    expect(email.hasAttribute('required')).toBe(false);
    expect(email.required).toBe(false);
    expect(email.getAttribute('aria-required')).not.toBe('true');
    const label = document.querySelector('label[for="contact-email"]');
    expect(label?.textContent).toContain(`(${forms.common.optionalMark})`);
    expect(label?.textContent).not.toContain(`(${forms.common.requiredMark})`);
  });

  it('still marks the full name as required', () => {
    mountForm('affidavit', <ContactFields />);
    expect(byId<HTMLInputElement>('contact-fullName').required).toBe(true);
  });
});

describe('PhoneField layout (country code and number line up)', () => {
  it('puts both labels, then both boxes, in one grid, with the hint below both', () => {
    mountForm('affidavit', <ContactFields />);
    const country = byId<HTMLSelectElement>('contact-phone-country');
    const number = byId<HTMLInputElement>('contact-phone-national');
    const grid = country.parentElement!;
    // Same grid cell parent: the two boxes share a row on wide screens, whatever the labels say.
    expect(number.parentElement).toBe(grid);
    expect(grid.className).toMatch(/sm:grid-flow-col/);
    expect([...grid.children].map((node) => node.tagName)).toEqual(['LABEL', 'SELECT', 'LABEL', 'INPUT']);
    // The hint is outside the grid, after both boxes, and still describes the number.
    const hint = byId('contact-phone-national-hint');
    expect(grid.contains(hint)).toBe(false);
    expect(number.getAttribute('aria-describedby')).toContain('contact-phone-national-hint');
    expect(number.required).toBe(true);
    expect(document.querySelector('label[for="contact-phone-national"]')?.textContent).toContain(`(${forms.common.requiredMark})`);
    expect(document.querySelector('label[for="contact-phone-country"]')?.textContent).toBe(forms.contact.fields.phoneCountry.label);
  });
});

describe('NotariseFields (T8.45)', () => {
  it('for a person in India: kind, status, signatories, a working-day date window and the four slots', () => {
    const out = staticFields(<NotariseFields />);
    expect(out).toContain('id="details-documentKind"');
    expect(out.match(/name="details\.documentStatus"/g)).toHaveLength(3);
    expect(out).toMatch(/id="details-signatories"[^>]*inputMode="numeric"|inputMode="numeric"[^>]*id="details-signatories"/i);
    const date = /<input[^>]*id="details-preferredDate"[^>]*>/.exec(out)?.[0] ?? '';
    expect(date).toContain('type="date"');
    expect(date).toContain(`min="${istDate(0)}"`);
    expect(date).toContain(`max="${istDate(60)}"`);
    expect(out.match(/name="details\.preferredSlot"/g)).toHaveLength(4);
    expect(out).not.toContain(forms.notarise.abroadExecutionGuidance);
  });

  it('for a person abroad: no date or slot, execution guidance instead', () => {
    const out = staticFields(<NotariseFields />, undefined, { residency: { kind: 'abroad' } });
    expect(out).not.toContain('details-preferredDate');
    expect(out).not.toContain('details.preferredSlot');
    expect(out).toContain(forms.notarise.abroadExecutionGuidance);
    expect(forms.notarise.abroadExecutionGuidance).toMatch(/Consulate/);
    expect(forms.notarise.abroadExecutionGuidance).toMatch(/notary/);
    expect(forms.notarise.abroadExecutionGuidance).toMatch(/apostille/);
    expect(out).toContain('id="details-documentKind"');
  });

  it('switching residency mounts and unmounts the pickers and drops their values', () => {
    const form = mountForm('notarise-now', (
      <>
        <ContactFields />
        <NotariseFields />
      </>
    ));
    expect(document.getElementById('details-preferredDate')).not.toBeNull();
    setField('details-preferredDate', istDate(3));
    choose('details.preferredSlot', '12-14');
    expect(form.api().getValues('details.preferredSlot')).toBe('12-14');

    choose('contact.residency.kind', 'abroad');
    expect(document.getElementById('details-preferredDate')).toBeNull();
    expect(document.body.textContent).toContain(forms.notarise.abroadExecutionGuidance);
    expect(form.api().getValues('details.preferredDate')).toBeUndefined();
    expect(form.api().getValues('details.preferredSlot')).toBeUndefined();

    choose('contact.residency.kind', 'india');
    expect(document.getElementById('details-preferredDate')).not.toBeNull();
  });

  it('istDate counts on the India calendar', () => {
    const lateUtc = new Date('2026-12-14T19:00:00Z'); // 00:30 on 15 Dec in India
    expect(istDate(0, lateUtc)).toBe('2026-12-15');
    expect(istDate(60, lateUtc)).toBe('2027-02-13');
  });

  it('names its fields', () => {
    const label = withDeliveryLabel(withApplicantLabels(notariseFieldLabel(forms)));
    for (const path of leafPaths('details', DETAILS['notarise-now']())) expect(label(path), path).toBeTruthy();
  });
});

describe('DraftingFields (T8.46)', () => {
  it('shows the catalogue picker, a custom title, parties, property, facts and needs', () => {
    const out = staticFields(<DraftingFields />);
    expect(out).toContain('id="details-catalogueItemId"');
    expect(out).toContain('type="search"');
    for (const id of ['customTitle', 'briefFacts', 'needs']) expect(out).toContain(`id="details-${id}"`);
    expect(out.match(/name="details-involvesImmovableProperty"/g)).toHaveLength(2);
    expect(out.match(/type="checkbox"/g)).toHaveLength(3);
    expect(out).not.toContain('details-propertyDistrict');
    // The parties are their own block after the full name (DraftingParties), not a count.
    expect(out).not.toContain('details-partiesCount');
  });

  it('pre-selects a deed, agreement or NRI title from the form default (the ?item= path)', () => {
    const item = ALL_CATALOGUE_ITEMS.find((i) => i.kind === 'deed')!;
    const out = staticFields(<DraftingFields />, { catalogueItemId: item.id });
    expect(out).toContain(item.title.replaceAll('&', '&amp;').replaceAll("'", '&#x27;'));
    expect(out).toContain(forms.picker.change);
    expect(out).not.toContain('type="search"');
  });

  it('searches only deed, agreement and NRI titles, and stores the chosen ID as the form value', () => {
    const form = mountForm('document-drafting', <DraftingFields />);
    setField('details-catalogueItemId', 'sale');
    const buttons = [...document.querySelectorAll('ul button')];
    expect(buttons.length).toBeGreaterThan(0);
    const affidavitTitles = new Set(ALL_CATALOGUE_ITEMS.filter((i) => i.kind === 'affidavit').map((i) => i.title));
    for (const button of buttons) expect(affidavitTitles.has(button.textContent ?? '')).toBe(false);
    act(() => (buttons[0] as HTMLButtonElement).click());
    const chosen = form.api().getValues('details.catalogueItemId') as string;
    expect(['deed', 'agreement', 'nri']).toContain(ALL_CATALOGUE_ITEMS.find((i) => i.id === chosen)?.kind);
    expect(document.getElementById('details-catalogueItemId')).toBeNull();
    // Change goes back to the search
    return press(forms.picker.change).then(() => expect(document.getElementById('details-catalogueItemId')).not.toBeNull());
  });

  it('Enter in the search box does not send the form', () => {
    mountForm('document-drafting', <DraftingFields />);
    const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
    byId('details-catalogueItemId').dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
  });

  it('asks for the property district only after "yes", and keeps real booleans', () => {
    const form = mountForm('document-drafting', <DraftingFields />);
    expect(document.getElementById('details-propertyDistrict')).toBeNull();
    choose('details-involvesImmovableProperty', 'yes');
    expect(form.api().getValues('details.involvesImmovableProperty')).toBe(true);
    expect(document.getElementById('details-propertyDistrict')).not.toBeNull();
    choose('details-involvesImmovableProperty', 'no');
    expect(form.api().getValues('details.involvesImmovableProperty')).toBe(false);
    expect(document.getElementById('details-propertyDistrict')).toBeNull();
    act(() => byId<HTMLInputElement>('details-needs-stampPaper').click());
    expect(form.api().getValues('details.needs')).toEqual({ stampPaper: true, notarisation: false, registrationGuidance: false });
  });

  it('names its fields', () => {
    const label = withDeliveryLabel(withApplicantLabels(draftingFieldLabel(forms)));
    for (const path of leafPaths('details', DETAILS['document-drafting']())) expect(label(path), path).toBeTruthy();
  });
});

describe('DraftingParties (client request: party details after the full name)', () => {
  const p = forms.drafting.parties;
  const partyIds = (index: number) => ['fullName', 'relation', 'relativeName', 'age', 'address'].map((name) => `details-parties-${index}-${name}`);

  it('shows the first and second party with every field, and no ID-number field', () => {
    const out = staticFields(<DraftingParties />, { parties: defaultParties() });
    expect(out).toContain(p.first);
    expect(out).toContain(p.second);
    for (const id of [...partyIds(0), ...partyIds(1)]) expect(out).toContain(`id="${id}"`);
    expect(out).not.toContain('details-parties-2-');
    expect(out).not.toMatch(/name="[^"]*aadh?aa?r/i);
    expect(out).toContain(p.add);
    expect(out).not.toContain(p.remove);
    for (const relation of ['S/o', 'D/o', 'W/o', 'H/o', 'C/o']) expect(out).toContain(`>${relation}<`);
    expect(out).toMatch(/id="details-parties-0-age"[^>]*inputMode="numeric"|inputMode="numeric"[^>]*id="details-parties-0-age"/i);
    expect(out).toMatch(/<textarea[^>]*id="details-parties-1-address"/);
  });

  it('adds parties up to the limit, removes added ones, and keeps the first two', async () => {
    const form = mountForm('document-drafting', <DraftingParties />);
    await press(p.add);
    expect(document.body.textContent).toContain(partyHeading(forms, 2));
    expect(document.activeElement?.id).toBe('details-parties-2-fullName');
    setField('details-parties-2-fullName', 'Third Person');
    expect((form.api().getValues('details.parties') as unknown[]).length).toBe(3);

    await press(p.remove);
    expect(document.getElementById('details-parties-2-fullName')).toBeNull();
    expect((form.api().getValues('details.parties') as unknown[]).length).toBe(2);

    for (let i = 2; i < 10; i += 1) await press(p.add);
    expect(document.getElementById('details-parties-9-fullName')).not.toBeNull();
    expect(document.body.textContent).toContain(p.limitReached);
    expect([...document.querySelectorAll('button')].some((b) => b.textContent === p.add)).toBe(false);
    // Only the added parties (3 to 10) can be removed.
    expect([...document.querySelectorAll('button')].filter((b) => b.textContent === p.remove)).toHaveLength(8);
  });

  it('labels party errors with the party, for the error summary', () => {
    expect(partyFieldLabel(forms, 'details.parties.0.age')).toBe(`${p.first}: ${forms.drafting.fields.partyAge.label}`);
    expect(partyFieldLabel(forms, 'details.parties.4.address')).toBe(`${partyHeading(forms, 4)}: ${forms.drafting.fields.partyAddress.label}`);
    expect(partyFieldLabel(forms, 'details.parties.4.aadhaar')).toBeUndefined();
    expect(draftingFieldLabel(forms)('details.parties.1.relation')).toBe(`${p.second}: ${forms.drafting.fields.partyRelation.label}`);
  });

  it('is placed straight after the full name in the drafting form', () => {
    mount(
      <EnquiryForm service="document-drafting" forms={forms} errors={errors} defaultDetails={defaultDetailsFor('document-drafting')} afterFullName={<DraftingParties />}>
        <DraftingFields />
      </EnquiryForm>,
    );
    const ids = [...document.querySelectorAll('input, select, textarea')].map((node) => node.id).filter(Boolean);
    const name = ids.indexOf('contact-fullName');
    expect(name).toBeGreaterThanOrEqual(0);
    expect(ids[name + 1]).toBe('details-parties-0-fullName');
    expect(ids.indexOf('details-parties-1-address')).toBeLessThan(ids.indexOf('contact-phone-national'));
  });
});

describe('Advocate notice parties in place of the full name (client request 2026-12)', () => {
  function mountNotice() {
    const box: { api?: Api } = {};
    mount(
      <EnquiryForm
        service="advocate-notice"
        forms={forms}
        errors={errors}
        defaultDetails={defaultDetailsFor('advocate-notice')}
        afterFullName={<NoticeParties />}
        fullNameFromFirstParty
      >
        <Probe onApi={(api) => (box.api = api)} />
        <AdvocateNoticeFields />
      </EnquiryForm>,
    );
    return () => box.api as Api;
  }

  it('shows the first and second party where the full name was, and no full name field', () => {
    mountNotice();
    expect(document.getElementById('contact-fullName')).toBeNull();
    const ids = [...document.querySelectorAll('input, select, textarea')].map((node) => node.id).filter(Boolean);
    expect(ids[0]).toBe('details-parties-0-fullName');
    expect(ids.indexOf('details-parties-1-address')).toBeLessThan(ids.indexOf('contact-phone-national'));
    expect(document.body.textContent).toContain(forms.advocate.noticeParties.heading);
    expect([...document.querySelectorAll('button')].some((b) => b.textContent === forms.drafting.parties.remove)).toBe(false);
  });

  it('sends the first party name as the contact name', async () => {
    const api = mountNotice();
    await act(async () => {
      await api().trigger();
    });
    // Blank first party: the name error sits on the party, not on a hidden contact field.
    expect(api().getFieldState('details.parties.0.fullName').invalid).toBe(true);
    setField('details-parties-0-fullName', 'Asha Rao');
    await act(async () => {
      await api().trigger();
    });
    expect(api().getFieldState('contact.fullName').invalid).toBe(false);
  });

  it('a public notice needs only the first party: the second can be removed, and comes back for a legal notice', async () => {
    mountNotice();
    choose('details.notice.kind', 'public_notice');
    await press(forms.drafting.parties.remove);
    expect(document.getElementById('details-parties-1-fullName')).toBeNull();
    choose('details.notice.kind', 'legal_notice');
    expect(document.getElementById('details-parties-1-fullName')).not.toBeNull();
  });

  it('labels party errors with the notice heading for the list itself', () => {
    const label = advocateNoticeFieldLabel(forms);
    expect(label('details.parties')).toBe(forms.advocate.noticeParties.heading);
    expect(label('details.parties.1.age')).toBe(`${forms.drafting.parties.second}: ${forms.drafting.fields.partyAge.label}`);
  });
});

describe('AffidavitFields (T8.47)', () => {
  it('shows the affidavit picker, title, purpose, deponent question, place and the denomination last', () => {
    const out = staticFields(<AffidavitFields />);
    for (const id of ['catalogueItemId', 'customTitle', 'purpose', 'executionPlace', 'denomination']) expect(out).toContain(`id="details-${id}"`);
    expect(out.match(/name="details\.executionPlace"/g)).toHaveLength(4);
    expect(out.match(/name="details-deponentIsApplicant"/g)).toHaveLength(2);
    for (const label of Object.values(forms.affidavit.executionPlace)) expect(out).toContain(label);
    // Removed at the client's request.
    expect(out).not.toContain('details-receivingAuthority');
    expect(out).not.toContain('details-needStampPaper');
    // "Affidavit Denomination": a required select with the six stamp values, Rs. 10 to Rs. 1,000, at the bottom.
    expect(out).toContain(forms.affidavit.fields.denomination.label);
    const select = /<select[^>]*id="details-denomination"[^>]*>(.*?)<\/select>/s.exec(out);
    expect(select?.[0]).toMatch(/required/);
    expect(select?.[1]?.match(/<option/g)).toHaveLength(DENOMINATIONS.length + 1);
    for (const d of DENOMINATIONS) expect(select?.[1]).toContain(`value="${d.id}">${d.label}<`);
    expect(out.lastIndexOf('id="details-denomination"')).toBeGreaterThan(out.lastIndexOf('details.executionPlace'));
  });

  it('pre-selects an affidavit title from the form default', () => {
    const item = ALL_CATALOGUE_ITEMS.find((i) => i.kind === 'affidavit')!;
    const out = staticFields(<AffidavitFields />, { catalogueItemId: item.id });
    expect(out).toContain(forms.picker.change);
    expect(out).not.toContain('type="search"');
  });

  it('offers only affidavit titles', () => {
    mountForm('affidavit', <AffidavitFields />);
    setField('details-catalogueItemId', 'name');
    const kinds = new Set([...document.querySelectorAll('ul button')].map((b) => ALL_CATALOGUE_ITEMS.find((i) => i.title === b.textContent)?.kind));
    expect([...kinds]).toEqual(['affidavit']);
  });

  it('names its fields', () => {
    const label = withDeliveryLabel(withApplicantLabels(affidavitFieldLabel(forms)));
    for (const path of leafPaths('details', DETAILS.affidavit())) expect(label(path), path).toBeTruthy();
  });
});

// ---------------------------------------------------------------------------------------------
// MeeSeva (T8.48)
// ---------------------------------------------------------------------------------------------

describe('MeeSevaFields (T8.48)', () => {
  const department = MEESEVA_DEPARTMENTS.find((d) => d.services.some((s) => s.checklist.length >= 2))!;
  const service = department.services.find((s) => s.checklist.length >= 2)!;
  const other = department.services.find((s) => s.id !== service.id && s.checklist.length >= 1);

  it('lists the 9 departments; the service list and the checklist wait for a choice', () => {
    const out = staticFields(<MeeSevaFields checklist={meeseva.checklist} />);
    const select = /<select[^>]*id="details-departmentId"[^>]*>(.*?)<\/select>/s.exec(out)?.[1] ?? '';
    expect(select.match(/<option/g)).toHaveLength(10);
    expect(out).not.toContain('id="details-checklist"');
    // "What would you like next?" was removed; the optional FSC number took its place.
    expect(out).not.toContain('details.preferredVisit');
    const fsc = /<input[^>]*id="details-fscNumber"[^>]*>/.exec(out)?.[0] ?? '';
    expect(fsc).not.toBe('');
    expect(fsc).not.toMatch(/required/);
    expect(out).toContain(forms.meeseva.fields.fscNumber.label);
    expect(out.indexOf('id="details-fscNumber"')).toBeLessThan(out.indexOf('id="details-notes"'));
  });

  it('shows the services of the chosen department and the checklist of the chosen service', () => {
    const out = staticFields(<MeeSevaFields checklist={meeseva.checklist} />, { departmentId: department.id, serviceId: service.id });
    const select = /<select[^>]*id="details-serviceId"[^>]*>(.*?)<\/select>/s.exec(out)?.[1] ?? '';
    expect(select.match(/<option/g)).toHaveLength(department.services.length + 1);
    expect(out).toContain('id="details-checklist"');
    for (const item of service.checklist) expect(out).toContain(`id="details-checklist-${item.id}"`);
  });

  it('answers the checklist, fires meeseva_checklist_completed with the department, and resets on a change', async () => {
    const form = mountForm('meeseva-application', <MeeSevaFields checklist={meeseva.checklist} />, { details: {} });
    setField('details-departmentId', department.id);
    setField('details-serviceId', service.id);
    expect(form.api().getValues('details.checklist')).toEqual({});

    const [first, ...rest] = service.checklist;
    choose(`details-checklist-${first!.id}`, 'have');
    expect(form.api().getValues('details.checklist')).toEqual({ [first!.id]: 'have' });
    expect(track).not.toHaveBeenCalled();
    for (const item of rest) choose(`details-checklist-${item.id}`, 'need_help');
    expect(track).toHaveBeenCalledTimes(1);
    expect(track).toHaveBeenCalledWith('meeseva_checklist_completed', { department: department.id });
    expect(Object.keys(form.api().getValues('details.checklist') as object)).toHaveLength(service.checklist.length);

    // another service of the department: the old answers are not carried over
    if (other) {
      setField('details-serviceId', other.id);
      expect(form.api().getValues('details.checklist')).toEqual({});
    }
    // another department: the service and the answers are cleared
    const otherDepartment = MEESEVA_DEPARTMENTS.find((d) => d.id !== department.id)!;
    setField('details-departmentId', otherDepartment.id);
    expect(form.api().getValues('details.serviceId')).toBe('');
    expect(form.api().getValues('details.checklist')).toBeUndefined(); // no service: the checklist is not mounted, so it is not sent
  });

  it('passes the department to ChecklistInteractive', () => {
    const source = readFileSync(join(process.cwd(), 'src/components/forms/meeseva-fields.tsx'), 'utf8');
    expect(source).toContain('department={department.id}');
  });

  it('names its fields, and a checklist item by its own label', () => {
    const label = withDeliveryLabel(withApplicantLabels(meesevaFieldLabel(forms)));
    for (const path of leafPaths('details', { ...DETAILS['meeseva-application'](), checklist: undefined }).filter((p) => !p.endsWith('.checklist'))) expect(label(path), path).toBeTruthy();
    const item = service.checklist[0]!;
    expect(label(`details.checklist.${item.id}`)).toBe(item.label);
    expect(label('details.checklist')).toBe(forms.meeseva.fields.checklist.label);
    expect(label('details.checklist.unknown-item')).toBeUndefined();
  });
});

// ---------------------------------------------------------------------------------------------
// Advocate services (T8.49 to T8.51)
// ---------------------------------------------------------------------------------------------

describe('advocate field groups (T8.49 to T8.51)', () => {
  it('LegalSuggestionFields: area, facts, urgency, mode; the deadline only for "deadline soon"', () => {
    const out = staticFields(<LegalSuggestionFields />);
    expect(out).toContain('id="details-issueArea"');
    expect(out).toContain('id="details-briefFacts"');
    expect(out.match(/name="details\.urgency"/g)).toHaveLength(3);
    expect(out.match(/name="details\.consultationMode"/g)).toHaveLength(3);
    expect(out).not.toContain('details-deadlineDate');

    const form = mountForm('legal-suggestion', <LegalSuggestionFields />, { details: defaultDetailsFor('legal-suggestion') });
    expect(form.api().getValues('details.bciAcknowledged')).toBe(true);
    expect(document.getElementById('details-deadlineDate')).toBeNull();
    choose('details.urgency', 'deadline_soon');
    expect(document.getElementById('details-deadlineDate')).not.toBeNull();
    choose('details.urgency', 'routine');
    expect(document.getElementById('details-deadlineDate')).toBeNull();
    expect(form.api().getValues('details.deadlineDate')).toBeUndefined();
  });

  it('HireAdvocateFields: area, stage, forum, facts, mode and languages; court and case number once a case exists', () => {
    const out = staticFields(<HireAdvocateFields />);
    for (const id of ['practiceArea', 'matterStage', 'forum', 'briefFacts', 'languages']) expect(out).toContain(`id="details-${id}"`);
    expect(out.match(/name="details\.languages"/g)).toHaveLength(4);
    expect(out).not.toContain('details-courtLocation');

    const form = mountForm('hire-an-advocate', <HireAdvocateFields />, { details: defaultDetailsFor('hire-an-advocate') });
    expect(form.api().getValues('details.bciAcknowledged')).toBe(true);
    setField('details-matterStage', 'case_filed');
    expect(document.getElementById('details-courtLocation')).not.toBeNull();
    expect(document.getElementById('details-caseNumber')).not.toBeNull();
    setField('details-matterStage', 'pre_litigation');
    expect(document.getElementById('details-caseNumber')).toBeNull();
    act(() => byId<HTMLInputElement>('details-languages-te').click());
    act(() => byId<HTMLInputElement>('details-languages-en').click());
    expect(form.api().getValues('details.languages')).toEqual(['en', 'te']); // in the order shown
  });

  it('AdvocateNoticeFields: the nested union mounts one branch at a time', () => {
    const form = mountForm('advocate-notice', <AdvocateNoticeFields />, { details: defaultDetailsFor('advocate-notice') });
    expect(form.api().getValues('details.bciAcknowledged')).toBe(true);
    expect(document.getElementById('details-notice-recipientType')).not.toBeNull();
    expect(document.getElementById('details-notice-publication')).toBeNull();

    // the bank return memo date is for a dishonoured cheque only
    expect(document.getElementById('details-notice-bankReturnMemoDate')).toBeNull();
    setField('details-notice-topic', 'cheque_dishonour');
    expect(document.getElementById('details-notice-bankReturnMemoDate')).not.toBeNull();
    setField('details-notice-bankReturnMemoDate', '2026-11-10');
    setField('details-notice-recipientCity', 'Mancherial');
    setField('details-notice-briefFacts', 'A cheque given for a loan was returned unpaid.');
    setField('details-notice-topic', 'money_recovery');
    expect(document.getElementById('details-notice-bankReturnMemoDate')).toBeNull();
    expect(form.api().getValues('details.notice.bankReturnMemoDate')).toBeUndefined();

    // switching to a public notice drops the legal-notice keys and a topic that is not valid there
    choose('details.notice.kind', 'public_notice');
    expect(document.getElementById('details-notice-publication')).not.toBeNull();
    expect(document.getElementById('details-notice-recipientType')).toBeNull();
    const notice = form.api().getValues('details.notice') as Record<string, unknown>;
    expect(Object.keys(notice).sort()).toEqual(['briefFacts', 'district', 'kind', 'publication', 'topic']); // only the public-notice branch
    expect(notice.kind).toBe('public_notice');
    expect(notice.topic).toBe('');
    expect(notice.briefFacts).toBe('A cheque given for a loan was returned unpaid.');
    const topics = [...byId<HTMLSelectElement>('details-notice-topic').options].map((o) => o.value).filter(Boolean);
    expect(topics).toContain('name_change');
    expect(topics).not.toContain('cheque_dishonour');

    choose('details.notice.kind', 'legal_notice');
    expect(document.getElementById('details-notice-recipientType')).not.toBeNull();
    expect(document.getElementById('details-notice-publication')).toBeNull();
  });

  it('AdvocateNoticeFields asks for the advocate-review acknowledgement as a real checkbox', () => {
    const out = staticFields(<AdvocateNoticeFields />, { notice: { kind: 'legal_notice' } });
    expect(out).toContain('id="details-advocateReviewAcknowledged"');
    expect(out).toContain(forms.advocate.advocateReviewAcknowledged);
    expect(out).not.toMatch(/id="details-advocateReviewAcknowledged"[^>]*checked/);
    const form = mountForm('advocate-notice', <AdvocateNoticeFields />, { details: defaultDetailsFor('advocate-notice') });
    act(() => byId<HTMLInputElement>('details-advocateReviewAcknowledged').click());
    expect(form.api().getValues('details.advocateReviewAcknowledged')).toBe(true);
  });

  it('names its fields, in both notice branches', () => {
    for (const path of leafPaths('details', DETAILS['legal-suggestion']())) expect(legalSuggestionFieldLabel(forms)(path), path).toBeTruthy();
    for (const path of leafPaths('details', DETAILS['hire-an-advocate']())) expect(hireAdvocateFieldLabel(forms)(path), path).toBeTruthy();
    const label = withDeliveryLabel(advocateNoticeFieldLabel(forms));
    const publicNotice = { ...DETAILS['advocate-notice'](), notice: { kind: 'public_notice', topic: 'name_change', publication: 'both', district: 'x', briefFacts: 'y' } };
    for (const path of [...leafPaths('details', DETAILS['advocate-notice']()), ...leafPaths('details', publicNotice)]) expect(label(path), path).toBeTruthy();
  });
});

// ---------------------------------------------------------------------------------------------
// ServiceForm and the loader (T8.52, T8.53)
// ---------------------------------------------------------------------------------------------

const serviceFormProps = (service: ServiceKey): ServiceFormProps => ({
  service,
  forms,
  errors,
  servicesStatic,
  meeseva: meeseva.checklist,
  backHref: `/services/${service}`,
});

describe('PanCardFields (9th service: NSDL PAN support)', () => {
  const namesIn = (out: string) => [...out.matchAll(/name="([^"]+)"/g)].map((m) => m[1] ?? '');

  it('shows the guidance note, the two request types, the two applicant types and the notes', () => {
    const out = staticFields(<PanCardFields />);
    expect(out).toContain(forms.pan.guidanceNote);
    expect(forms.pan.guidanceNote).toMatch(/never ask for your OTP, Aadhaar number or PAN number/);
    expect(out.match(/name="details\.requestType"/g)).toHaveLength(2);
    expect(out.match(/name="details\.applicantType"/g)).toHaveLength(2);
    expect(out).toContain('id="details-notes"');
    // The conditional fields start hidden.
    expect(out).not.toContain('details-businessType');
    expect(out).not.toContain('details.detailsToCorrect');
  });

  it('asks the business type only for a business, and the details to correct only for a correction', () => {
    const individual = staticFields(<PanCardFields />, { requestType: 'correction', applicantType: 'individual' });
    expect(individual).not.toContain('details-businessType');
    expect(individual.match(/name="details\.detailsToCorrect"/g)).toHaveLength(6);

    const business = staticFields(<PanCardFields />, { requestType: 'correction', applicantType: 'business' });
    expect(business).toContain('id="details-businessType"');
    expect(business.match(/name="details\.detailsToCorrect"/g)).toHaveLength(4);
    expect(business).not.toContain('value="fathers_name"');
    expect(business).not.toContain('value="photo_signature"');

    const newPan = staticFields(<PanCardFields />, { requestType: 'new_pan', applicantType: 'business' });
    expect(newPan).toContain('id="details-businessType"');
    expect(newPan).not.toContain('details.detailsToCorrect');
  });

  it('has no field for a PAN, Aadhaar or OTP value and no file input', () => {
    const out = staticFields(<PanCardFields />, { requestType: 'correction', applicantType: 'business' });
    const names = namesIn(out);
    expect(names.length).toBeGreaterThan(0);
    for (const name of names) expect(name, name).toMatch(/^details\.(requestType|applicantType|businessType|detailsToCorrect|notes)$/);
    expect(out).not.toContain('type="file"');
  });

  it('switching to a new PAN or to a business drops the values that no longer apply', () => {
    const form = mountForm('pan-card', <PanCardFields />);
    choose('details.requestType', 'correction');
    choose('details.applicantType', 'individual');
    choose('details.detailsToCorrect', 'name');
    choose('details.detailsToCorrect', 'fathers_name');
    expect(form.api().getValues('details.detailsToCorrect')).toEqual(['name', 'fathers_name']);

    choose('details.applicantType', 'business');
    expect(document.querySelector('input[value="fathers_name"]')).toBeNull();
    expect(form.api().getValues('details.detailsToCorrect') ?? []).not.toContain('fathers_name');
    expect(document.getElementById('details-businessType')).not.toBeNull();

    choose('details.requestType', 'new_pan');
    expect(document.getElementById('details-detailsToCorrect')).toBeNull();
    expect(form.api().getValues('details.detailsToCorrect')).toBeUndefined();

    choose('details.applicantType', 'individual');
    expect(document.getElementById('details-businessType')).toBeNull();
    expect(form.api().getValues('details.businessType')).toBeUndefined();
  });

  it('correctionFieldsFor hides individual-only details from a business', () => {
    expect(correctionFieldsFor('individual')).toHaveLength(6);
    expect(correctionFieldsFor(undefined)).toHaveLength(6);
    expect(correctionFieldsFor('business')).toEqual(['name', 'dob_or_registration', 'address', 'contact_details']);
  });

  it('names its fields', () => {
    const label = withDeliveryLabel(withApplicantLabels(panCardFieldLabel(forms)));
    for (const path of leafPaths('details', DETAILS['pan-card']())) expect(label(path), path).toBeTruthy();
  });
});

describe('ServiceForm (T8.52)', () => {
  it('has a branch for each of the 9 services', () => {
    expect(SERVICE_KEYS).toHaveLength(9);
    for (const service of SERVICE_KEYS) {
      expect(() => defaultDetailsFor(service)).not.toThrow();
      expect(() => itemKindsFor(service)).not.toThrow();
    }
    const source = readFileSync(join(process.cwd(), 'src/components/forms/service-form.tsx'), 'utf8');
    expect(source).toContain('assertNever(service)');
    expect(source.match(/return assertNever\(service\)/g)?.length).toBeGreaterThanOrEqual(3);
  });

  it.each(SERVICE_KEYS.filter((s) => !isAdvocateService(s)))('%s renders its form on the server without window', (service) => {
    const out = html(<ServiceForm {...serviceFormProps(service)} />);
    expect(out).toContain('id="request"');
    expect(out).toContain('<form');
    expect(out).toContain(forms.contact.heading);
    expect(out).toContain(forms.common.submit);
    expect(out).toContain(forms.consent.privacyLabel.slice(0, 20));
  });

  it.each(ADVOCATE_SERVICES)('%s is behind the BCI gate: the gate shows, the form does not', (service) => {
    const out = html(<ServiceForm {...serviceFormProps(service)} />);
    expect(out).toContain(servicesStatic.bciGate.heading);
    expect(out).toContain(servicesStatic.bciGate.agree);
    expect(out).toContain(`href="/services/${service}"`);
    expect(out).not.toContain('<form');
    expect(isAdvocateService(service)).toBe(true);
  });

  it('only the three advocate services are gated', () => {
    expect(SERVICE_KEYS.filter(isAdvocateService)).toEqual(['legal-suggestion', 'hire-an-advocate', 'advocate-notice']);
  });

  it.each(DELIVERY_SERVICES.filter((s) => !isAdvocateService(s)))('%s ends with "How do you want to get this?", just before consent', (service) => {
    const out = html(<ServiceForm {...serviceFormProps(service)} />);
    const at = out.indexOf('id="details-delivery"');
    expect(at).toBeGreaterThan(0);
    expect(out.match(/name="details.delivery"/g)).toHaveLength(DELIVERY_METHODS.length);
    expect(at).toBeGreaterThan(out.indexOf('id="contact-phone-national"'));
    expect(at).toBeLessThan(out.indexOf('id="consent-privacyNotice"'));
    // every other details field comes before it
    const lastOther = Math.max(...[...out.matchAll(/id="details-(?!delivery)[^"]*"/g)].map((m) => m.index ?? -1));
    expect(lastOther).toBeLessThan(at);
  });

  // Gate acceptance lives in sessionStorage: clear it so these tests neither depend on nor leak it.
  it('advocate notice ends with the delivery question once the gate is accepted', async () => {
    window.sessionStorage.clear();
    mount(<ServiceForm {...serviceFormProps('advocate-notice')} />);
    await press(servicesStatic.bciGate.agree);
    const delivery = byId('details-delivery');
    expect(delivery.compareDocumentPosition(byId('consent-privacyNotice')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    window.sessionStorage.clear();
  });

  it.each(['legal-suggestion', 'hire-an-advocate'] as const)('%s does not ask the delivery question', async (service) => {
    window.sessionStorage.clear();
    mount(<ServiceForm {...serviceFormProps(service)} />);
    await press(servicesStatic.bciGate.agree);
    expect(document.querySelector('form')).not.toBeNull();
    expect(document.getElementById('details-delivery')).toBeNull();
    window.sessionStorage.clear();
  });

  it('shows the form after the gate is accepted, with bciAcknowledged already true', async () => {
    mount(<ServiceForm {...serviceFormProps('legal-suggestion')} revealedHeading="Ask about a legal issue" />);
    expect(document.querySelector('form')).toBeNull();
    await press(servicesStatic.bciGate.agree);
    expect(document.querySelector('form')).not.toBeNull();
    expect(document.body.textContent).toContain('Ask about a legal issue');
    expect(track).toHaveBeenCalledWith('bci_acknowledged', { service: 'legal-suggestion' });
    expect(document.getElementById('details-issueArea')).not.toBeNull();
  });

  it('defaults make each advocate payload pass the schema without asking again', () => {
    for (const service of ADVOCATE_SERVICES) {
      const { bciAcknowledged: _ignored, ...rest } = DETAILS[service]();
      void _ignored;
      const result = EnquiryRequest.safeParse({ service, ...envelope(), details: { ...rest, bciAcknowledged: defaultDetailsFor(service).bciAcknowledged } });
      expect(result.success, service).toBe(true);
    }
    expect(defaultDetailsFor('advocate-notice')).toEqual({ bciAcknowledged: true, parties: defaultParties(), notice: { kind: 'legal_notice' } });
  });

  it('defaults set the first branch of each union', () => {
    expect(defaultDetailsFor('e-bond-paper')).toEqual({ purchaseFor: { kind: 'self' }, stamp: { denomination: { kind: 'preset' } } });
    expect(defaultDetailsFor('notarise-now')).toEqual({});
    expect(defaultDetailsFor('meeseva-application')).toEqual({});
  });

  describe('?item= prefill', () => {
    const deed = ALL_CATALOGUE_ITEMS.find((i) => i.kind === 'deed')!;
    const affidavit = ALL_CATALOGUE_ITEMS.find((i) => i.kind === 'affidavit')!;
    const nri = ALL_CATALOGUE_ITEMS.find((i) => i.kind === 'nri')!;
    const q = (id: string) => `?item=${encodeURIComponent(id)}`;

    it('accepts an ID of a kind the service takes', () => {
      expect(itemFromSearch(q(deed.id), 'document-drafting')?.id).toBe(deed.id);
      expect(itemFromSearch(q(nri.id), 'document-drafting')?.id).toBe(nri.id);
      expect(itemFromSearch(q(affidavit.id), 'affidavit')?.id).toBe(affidavit.id);
      for (const item of [deed, affidavit, nri]) expect(itemFromSearch(q(item.id), 'e-bond-paper')?.id).toBe(item.id);
    });

    it('ignores an ID of the wrong kind, an unknown or oversized ID, and services without a catalogue field', () => {
      expect(itemFromSearch(q(affidavit.id), 'document-drafting')).toBeUndefined();
      expect(itemFromSearch(q(deed.id), 'affidavit')).toBeUndefined();
      expect(itemFromSearch(q('no-such-item'), 'affidavit')).toBeUndefined();
      expect(itemFromSearch(q('x'.repeat(500)), 'affidavit')).toBeUndefined();
      expect(itemFromSearch('?item=', 'affidavit')).toBeUndefined();
      expect(itemFromSearch('', 'affidavit')).toBeUndefined();
      expect(itemFromSearch(q(deed.id), 'notarise-now')).toBeUndefined();
      expect(itemFromSearch(q(deed.id), 'legal-suggestion')).toBeUndefined();
      expect(itemFromSearch(`?item=${deed.id}&item=other`, 'document-drafting')?.id).toBe(deed.id);
    });

    it('feeds the default details of each catalogue service', () => {
      expect(defaultDetailsFor('document-drafting', deed)).toEqual({ catalogueItemId: deed.id, parties: defaultParties() });
      expect(defaultDetailsFor('document-drafting')).toEqual({ parties: defaultParties() });
      expect(defaultDetailsFor('affidavit', affidavit)).toEqual({ catalogueItemId: affidavit.id });
      expect(defaultDetailsFor('e-bond-paper', deed)).toMatchObject({ stamp: { documentType: { catalogueId: deed.id, label: deed.title.slice(0, 80) } } });
      expect(defaultDetailsFor('notarise-now', deed)).toEqual({});
    });

    it('reads window.location.search in the browser: the affidavit form opens with the title selected', () => {
      window.history.replaceState({}, '', `/services/affidavit${q(affidavit.id)}`);
      mount(<ServiceForm {...serviceFormProps('affidavit')} />);
      expect(document.getElementById('details-catalogueItemId')).toBeNull();
      expect(document.body.textContent).toContain(affidavit.title);
    });

    it('an ID of the wrong kind leaves the search box empty', () => {
      window.history.replaceState({}, '', `/services/affidavit${q(deed.id)}`);
      mount(<ServiceForm {...serviceFormProps('affidavit')} />);
      expect(document.getElementById('details-catalogueItemId')).not.toBeNull();
    });

    it('never reads searchParams from the server', () => {
      const source = readFileSync(join(process.cwd(), 'src/components/forms/service-form.tsx'), 'utf8');
      expect(source).toContain('window.location.search');
      expect(source).not.toContain('searchParams');
    });
  });

  it('prefills the e-Bond document type from ?item= and keeps the catalogue ID in the form', () => {
    const deed = ALL_CATALOGUE_ITEMS.find((i) => i.kind === 'deed')!;
    window.history.replaceState({}, '', `/services/e-bond-paper?item=${encodeURIComponent(deed.id)}`);
    mount(<ServiceForm {...serviceFormProps('e-bond-paper')} />);
    expect(byId<HTMLInputElement>('details-stamp-documentType-label').value).toBe(deed.title.slice(0, 80));
    expect(document.querySelector<HTMLInputElement>('input[name="details.stamp.documentType.catalogueId"]')?.value).toBe(deed.id);
  });
});

describe('ServiceFormLoader (T8.53)', () => {
  type ObserverCall = { callback: IntersectionObserverCallback; options: IntersectionObserverInit | undefined; disconnected: boolean };
  let observers: ObserverCall[] = [];

  beforeEach(() => {
    observers = [];
    class FakeObserver {
      private readonly call: ObserverCall;
      constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
        this.call = { callback, options, disconnected: false };
        observers.push(this.call);
      }
      observe() {}
      unobserve() {}
      takeRecords() {
        return [];
      }
      disconnect() {
        this.call.disconnected = true;
      }
    }
    vi.stubGlobal('IntersectionObserver', FakeObserver);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    window.location.hash = '';
  });

  it.each(SERVICE_KEYS)('%s: a static placeholder with its heading, a start button and a reserved height', (service) => {
    const out = html(<ServiceFormLoader {...serviceFormProps(service)} />);
    expect(out).toContain('id="request"');
    expect(out).toContain(forms.common.requestHeading);
    expect(out).toContain(forms.common.startRequest);
    expect(out).toContain(`min-height:${PLACEHOLDER_MIN_HEIGHT_REM[service]}rem`);
    expect(out).not.toContain('<form');
    expect(out).not.toContain('aria-busy');
  });

  it('reserves a height for every service', () => {
    for (const service of SERVICE_KEYS) expect(PLACEHOLDER_MIN_HEIGHT_REM[service]).toBeGreaterThan(0);
  });

  it('observes the placeholder with a 600px margin and loads the form when it comes near', async () => {
    mount(<ServiceFormLoader {...serviceFormProps('notarise-now')} />);
    expect(observers).toHaveLength(1);
    expect(observers[0]!.options?.rootMargin).toBe('600px 0px');
    expect(document.querySelector('form')).toBeNull();

    // not near yet: nothing happens
    await act(async () => observers[0]!.callback([{ isIntersecting: false } as IntersectionObserverEntry], {} as IntersectionObserver));
    expect(document.querySelector('form')).toBeNull();

    await act(async () => observers[0]!.callback([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver));
    await vi.waitFor(() => expect(document.querySelector('form')).not.toBeNull(), { timeout: 5000 });
    expect(document.getElementById('details-documentKind')).not.toBeNull();
    expect(document.querySelectorAll('#request')).toHaveLength(1);
    expect(observers[0]!.disconnected).toBe(true);
  });

  it('loads at once when the URL hash is #request', async () => {
    window.location.hash = '#request';
    mount(<ServiceFormLoader {...serviceFormProps('affidavit')} />);
    await frame();
    await vi.waitFor(() => expect(document.querySelector('form')).not.toBeNull(), { timeout: 5000 });
  });

  it('loads when the hash changes to #request (a call-back button on the page)', async () => {
    mount(<ServiceFormLoader {...serviceFormProps('affidavit')} />);
    expect(document.querySelector('form')).toBeNull();
    await act(async () => {
      window.location.hash = '#request';
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    });
    await vi.waitFor(() => expect(document.querySelector('form')).not.toBeNull(), { timeout: 5000 });
  });

  it('loads on the start button, keeping keyboard focus on the form block', async () => {
    const view = mount(<ServiceFormLoader {...serviceFormProps('document-drafting')} />);
    await press(forms.common.startRequest);
    expect(view.el.firstElementChild?.getAttribute('tabindex')).toBe('-1');
    expect(document.activeElement).toBe(view.el.firstElementChild);
    await vi.waitFor(() => expect(document.querySelector('form')).not.toBeNull(), { timeout: 5000 });
    expect(document.activeElement).toBe(view.el.firstElementChild);
  });

  it('keeps the placeholder with a loading message while the chunk downloads', async () => {
    mount(<ServiceFormLoader {...serviceFormProps('document-drafting')} />);
    await act(async () => observers[0]!.callback([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver));
    // either still loading (placeholder, aria-busy) or already loaded (form): never an empty gap
    const busy = document.querySelector('section[aria-busy="true"]');
    expect(busy !== null || document.querySelector('form') !== null).toBe(true);
    await vi.waitFor(() => expect(document.querySelector('form')).not.toBeNull(), { timeout: 5000 });
  });

  it('loads the form as a next/dynamic client-only chunk, not in the loader bundle', () => {
    const source = readFileSync(join(process.cwd(), 'src/components/forms/service-form-loader.tsx'), 'utf8');
    expect(source).toContain('dynamic(');
    expect(source).toContain('import("@/components/forms/service-form")');
    expect(source).toContain('ssr: false');
    expect(source).toContain('"600px 0px"');
    expect(source).not.toMatch(/^import (?!type).*from "@\/components\/forms\/service-form";/m);
    expect(source).not.toMatch(/^import (?!type).*from "@\/components\/forms\/(?:enquiry-form|e-bond|[a-z-]+-fields)/m);
  });
});

// ---------------------------------------------------------------------------------------------
// Client bundle import boundary (tech.md A6, structure.md A3)
// ---------------------------------------------------------------------------------------------

const BATCH3_FILES = [
  'src/components/forms/e-bond/purchase-step.tsx',
  'src/components/forms/applicant-fields.tsx',
  'src/components/forms/e-bond/stamp-step.tsx',
  'src/components/forms/e-bond/review-step.tsx',
  'src/components/forms/e-bond/e-bond-stepper.tsx',
  'src/components/forms/notarise-fields.tsx',
  'src/components/forms/drafting-fields.tsx',
  'src/components/forms/affidavit-fields.tsx',
  'src/components/forms/meeseva-fields.tsx',
  'src/components/forms/legal-suggestion-fields.tsx',
  'src/components/forms/hire-advocate-fields.tsx',
  'src/components/forms/advocate-notice-fields.tsx',
  'src/components/forms/service-form.tsx',
  'src/components/forms/service-form-loader.tsx',
  'src/components/forms/field-controls.tsx',
  'src/components/forms/enquiry-form.tsx',
  'src/components/forms/enquiry-form-context.tsx',
];

function specifiers(source: string): string[] {
  return [...source.matchAll(/(?:from|import)\s*\(?\s*["']([^"']+)["']/g)].map((m) => m[1] as string);
}

describe('client bundle boundary', () => {
  it.each(BATCH3_FILES)('%s is a client module that imports nothing server-only', (file) => {
    const source = readFileSync(join(process.cwd(), file), 'utf8');
    expect(source.startsWith('"use client";')).toBe(true);
    for (const spec of specifiers(source)) {
      expect(spec, `${file} imports ${spec}`).not.toMatch(/^node:/);
      expect(spec).not.toBe('server-only');
      expect(spec).not.toMatch(/^@\/lib\/(?:env\/server|container|adapters|hash)/);
      expect(spec).not.toMatch(/^@\/(?:emails|sanity)/);
      expect(spec).not.toMatch(/^(?:sanity|next-sanity|styled-components|@sanity|@upstash|resend|@react-email)/);
      expect(spec).not.toMatch(/^libphonenumber-js(?:\/(?:max|mobile))?$/);
      expect(spec, `${file} should use the @/ alias`).not.toMatch(/^\.\.?\//);
    }
  });

  it('the catalogue data reaches the form only through the schema and the picker, never through a page import', () => {
    for (const file of BATCH3_FILES) {
      const source = readFileSync(join(process.cwd(), file), 'utf8');
      expect(source, file).not.toMatch(/@\/data\/catalogue\/(?:affidavits|deeds|agreements|nri)"/);
    }
  });

  it('keeps analytics calls out of the field groups (they only reach track through ChecklistInteractive)', () => {
    for (const file of BATCH3_FILES.filter((f) => f.includes('-fields.tsx') || f.includes('/e-bond/'))) {
      expect(readFileSync(join(process.cwd(), file), 'utf8'), file).not.toContain('@/lib/analytics/track');
    }
  });
});
