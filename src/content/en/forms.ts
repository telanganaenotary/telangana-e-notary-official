import type { FormsDictionary } from "@/lib/i18n/types";

// Enquiry form copy (docs/02 A6, docs/04 A4, docs/05 A6). Copy rules: the banned-word list in
// tech.md A6 applies (BCI Rule 36). The short notice and the two consent labels are the legal text
// of docs/05 A6.2 and A6.3: change them only together with PRIVACY_POLICY_VERSION in
// src/content/en/legal/versions.ts. The server hashes exactly these strings into `noticeTextSha256`
// (see consentNoticeText in src/lib/domain/enquiry/notice.ts).

export const forms = {
  common: {
    requiredMark: "required",
    optionalMark: "optional",
    whyWeAsk: "Why we ask",
    submit: "Send request",
    submitting: "Sending\u2026",
    next: "Next",
    back: "Back",
    review: "Review",
    stepOfTemplate: "Step {current} of {total}",
    errorSummaryHeading: "Please fix these before sending",
    sensitiveDataWarning: "Please do not enter Aadhaar, PAN, bank or medical details.",
    selectPlaceholder: "Select\u2026",
    outsideTelangana: "Outside Telangana",
    yes: "Yes",
    no: "No",
    requestHeading: "Send your request",
    formLoading: "Loading the form\u2026",
    startRequest: "Start your request",
  },

  picker: {
    resultsFound: "Matching titles are listed below.",
    noResults: "No titles match. Type the name in the box below instead.",
    selectedLabel: "Selected",
    change: "Change",
  },

  contact: {
    heading: "Your contact details",
    intro: "We use these only to respond to this request.",
    fields: {
      fullName: { label: "Full name", why: "To address you correctly when we call back." },
      phoneCountry: { label: "Country code" },
      phone: {
        label: "Mobile number",
        hint: "Enter the number without the country code. A leading 0 is fine.",
        why: "To call you back about this request.",
      },
      email: {
        label: "Email",
        hint: "Optional, unless you choose email as your preferred contact.",
        why: "To send you an acknowledgement with your reference number.",
      },
      preferredContact: { label: "How should we contact you?" },
      preferredLanguage: { label: "Preferred language" },
      residencyKind: { label: "Where do you live?" },
      district: { label: "District", why: "To plan the call-back and the delivery." },
      country: { label: "Country", why: "To choose a suitable call-back time." },
      timeZone: { label: "Time zone", hint: "For example Asia/Dubai.", why: "To call you at a sensible hour." },
      callbackWindow: {
        label: "When should we call you back? (India time)",
        why: "Our support team works Monday to Saturday, 10:00 AM to 9:00 PM IST.",
      },
    },
    preferredContact: { call: "Phone call", whatsapp: "WhatsApp", email: "Email" },
    preferredLanguage: { en: "English", te: "Telugu", hi: "Hindi", ur: "Urdu" },
    residencyKind: { india: "I live in India", abroad: "I live outside India" },
    callbackWindow: {
      "07-10": "7 AM to 10 AM IST",
      "10-13": "10 AM to 1 PM IST",
      "13-16": "1 PM to 4 PM IST",
      "16-19": "4 PM to 7 PM IST",
      "19-22": "7 PM to 10 PM IST",
    },
  },

  honeypot: { label: "Leave this empty" },

  phone: {
    errorIndia: "Enter a 10-digit Indian mobile number that starts with 6, 7, 8 or 9.",
    errorTemplate: "Enter a valid mobile number for {country} (country code +{code}), without the country code.",
  },

  consent: {
    heading: "Consent",
    opensInNewTab: "(opens in a new tab)",
    whyWeAskSummary:
      "Why we ask: we need your details to call you back and to handle this request. We keep them only for that, and for records the law requires. You can withdraw consent at any time.",
    // docs/05 A6.2, word for word.
    shortNotice: [
      { text: "How we use your details.", strong: true },
      {
        text: " We use your name, phone number, email (if given), location and the details you enter only to respond to this request: to call you back, prepare and deliver your documents, book a notary appointment, or pass your request to an independent advocate, and to keep records required by law. We share them only with our service providers: Resend (email), Meta WhatsApp (messages, only if you opt in), Cloudflare (spam protection), Upstash (abuse prevention) and Vercel (hosting). If you go ahead, Razorpay (payment link) and India Post or a courier (delivery) receive only the details they need. Google Analytics receives anonymous usage statistics only, never your form details. Some of these providers process data outside India. ",
      },
      { text: "Please do not enter Aadhaar, PAN, bank or medical details.", strong: true },
      {
        text: " You can withdraw consent, or ask us to correct or erase your data, at any time by writing to privacy@telanganaenotary.com or using our ",
      },
      { text: "Grievance page", href: "/legal/grievance" },
      { text: ". You can also complain to the Data Protection Board of India. " },
      { text: "Full Privacy Notice", href: "/legal/privacy" },
    ],
    // docs/05 A6.3, exact labels.
    privacyLabel:
      "I am 18 or older. I have read the Privacy Notice and consent to Telangana e-Notary processing the details above for this request.",
    whatsappLabel:
      "Send me updates about this request on WhatsApp at the number above. You can reply STOP at any time.",
    fullNoticeLink: { label: "Full Privacy Notice", href: "/legal/privacy" },
  },

  eBond: {
    steps: ["Purchase type", "Applicant", "Stamp details", "Review", "Submit"],
    fields: {
      purchaseFor: { label: "Who is the stamp paper for?" },
      whomName: { label: "Name of the person it is for", why: "The stamp vendor records who the stamp paper is bought for." },
      whomAddress: { label: "Address of that person" },
      organisationName: { label: "Organisation name" },
      representativeName: { label: "Representative's name" },
      representativeDesignation: { label: "Representative's designation" },
      organisationAddress: { label: "Organisation address" },
      gender: { label: "Gender", why: "The stamp vendor's register asks for it." },
      relation: { label: "Relation" },
      relativeName: { label: "Name of father, mother, spouse or guardian", why: "The stamp vendor's register asks for it." },
      addressLine1: { label: "House number and street" },
      villageTown: { label: "Village or town" },
      mandal: { label: "Mandal", hint: "Optional." },
      addressDistrict: { label: "District" },
      addressState: { label: "State or Union Territory" },
      pin: { label: "PIN code" },
      stampCategory: { label: "Stamp category" },
      denomination: { label: "Stamp value", hint: "Choose \u201CHelp me decide\u201D if you are unsure. We confirm the correct value with you." },
      otherAmount: { label: "Amount in rupees", hint: "From 10 to 5,00,000." },
      quantity: { label: "Number of stamp papers", hint: "From 1 to 10." },
      documentType: { label: "Document it is for", hint: "Search our list or type the name." },
      purpose: { label: "What will the stamp paper be used for?", why: "To check that the stamp value suits the document." },
      placeState: { label: "State where it will be used" },
      placeDistrict: { label: "District where it will be used" },
      collection: {
        label: "How should we deliver it?",
        hint: "We dispatch to the applicant address above unless you give us another address on the call.",
      },
      declaration: { label: "Declaration" },
    },
    purchaseFor: { self: "Myself", another_individual: "Another person", organisation: "An organisation" },
    denominationKind: { preset: "A standard value", other: "Another amount", help_me_decide: "Help me decide" },
    collection: {
      courier_speed_post: "Doorstep Delivery via India Speed Post / Courier (extra charges apply)",
      in_person_office: "I will collect it at the office",
      authorised_person: "My authorised representative will collect it",
    },
    reviewHeading: "Review your request",
    reviewIntro: "Check the details below. Use Back to change anything. Nothing is sent until you press Send request.",
    stampValueTemplate: "Government stamp value: Rs. {amount} for {quantity} stamp paper(s).",
    stampValueLabel: "Government stamp value",
    helpMeDecideNote: "No amount is needed now. We will call you to confirm the right stamp value for your document.",
    notProvided: "Not provided",
  },

  notarise: {
    fields: {
      documentKind: { label: "What do you want notarised?" },
      documentStatus: { label: "Is the document ready?" },
      signatories: { label: "Number of people signing", hint: "From 1 to 10." },
      preferredDate: {
        label: "Preferred date",
        hint: "Monday to Saturday, within the next 60 days. We confirm the place and slot on the call.",
      },
      preferredSlot: { label: "Preferred time" },
      notes: { label: "Anything else we should know?", hint: "Optional." },
    },
    documentKind: {
      affidavit: "Affidavit",
      agreement: "Agreement",
      declaration: "Declaration",
      true_copy_attestation: "True copy attestation",
      power_of_attorney: "Power of attorney",
      other: "Something else",
    },
    documentStatus: {
      ready_printed: "Ready and printed",
      need_drafting: "I need it drafted",
      need_stamp_paper: "I need stamp paper",
    },
    preferredSlot: { "10-12": "10 AM to 12 noon", "12-14": "12 noon to 2 PM", "14-16": "2 PM to 4 PM", "16-19": "4 PM to 7 PM" },
    abroadNote: "Living outside India? You can skip the date and time. We will call you back in the window you chose.",
    abroadExecutionGuidance:
      "Living outside India? Documents are usually signed before an Indian Consulate, or before a local notary with an apostille. Tell us your country and call-back window and we will explain the steps on a WhatsApp call. Stamp paper is arranged in India.",
    inPersonNote:
      "Notarisation happens in person before a Notary, at a place and time we confirm on the call. We do not notarise online.",
  },

  drafting: {
    fields: {
      catalogueItem: { label: "Document", hint: "Search our list of deeds and agreements." },
      customTitle: { label: "Or type the document name", hint: "Use this if you cannot find it in the list." },
      partiesCount: { label: "Number of parties", hint: "People or organisations signing the document." },
      involvesImmovableProperty: { label: "Does it involve land or a building?" },
      propertyDistrict: { label: "District where the property is", hint: "Optional." },
      briefFacts: { label: "Brief facts", hint: "A few lines are enough. We ask for more by phone.", why: "To prepare the first draft." },
      needs: { label: "Do you also need" },
    },
    needs: { stampPaper: "Stamp paper", notarisation: "Notarisation", registrationGuidance: "Guidance on registration" },
  },

  affidavit: {
    fields: {
      catalogueItem: { label: "Affidavit", hint: "Search our list of affidavits." },
      customTitle: { label: "Or type the affidavit name", hint: "Use this if you cannot find it in the list." },
      receivingAuthority: { label: "Who will receive it?", hint: "For example a passport office, a college or a bank." },
      purpose: { label: "What is it for?", why: "To draft the right wording." },
      deponentIsApplicant: { label: "Is the person making the affidavit also the applicant?" },
      executionPlace: { label: "Where will it be signed?" },
      needStampPaper: { label: "Do you need stamp paper?" },
    },
    executionPlace: {
      office_india: "In India, before a Notary we arrange",
      abroad_consulate: "At an Indian consulate abroad",
      abroad_notary_apostille: "Before a notary abroad, with apostille",
      not_sure: "I am not sure",
    },
  },

  meeseva: {
    fields: {
      department: { label: "Department" },
      service: { label: "Service" },
      checklist: {
        label: "Your documents",
        hint: "For each item, say whether you have it or need help. Documents are verified and shared securely with our team after your callback \u2014 do not enter ID numbers or upload files in this enquiry form.",
      },
      preferredVisit: { label: "What would you like next?" },
      notes: { label: "Anything else we should know?", hint: "Optional." },
    },
    checklistAnswer: { have: "I have it", need_help: "Need help" },
    preferredVisit: { visit_office: "I would rather visit the office", callback_first: "Please call me first (phone or WhatsApp)" },
    incompleteNote: "Answer every item in the checklist to continue.",
  },

  advocate: {
    fields: {
      issueArea: { label: "Area of the issue" },
      briefFacts: { label: "Brief facts", hint: "Keep it short. An advocate will ask for more.", why: "So the advocate can decide whether to take it up." },
      urgency: { label: "How urgent is it?" },
      deadlineDate: { label: "Deadline", hint: "Optional. Enter a date if there is one." },
      consultationMode: { label: "How would you like to talk?" },
      practiceArea: { label: "Area of the matter" },
      matterStage: { label: "Where does the matter stand?" },
      forum: { label: "Court or authority" },
      courtLocation: { label: "Court location", hint: "Optional." },
      caseNumber: { label: "Case number", hint: "Optional." },
      languages: { label: "Languages you are comfortable in" },
      noticeKind: { label: "Type of notice" },
      noticeTopic: { label: "Topic" },
      recipientType: { label: "Who is the notice for?" },
      recipientCity: { label: "City of the recipient" },
      eventDate: { label: "Date of the event", hint: "Optional." },
      bankReturnMemoDate: { label: "Date of the bank's return memo", hint: "For a dishonoured cheque." },
      amount: { label: "Amount in rupees", hint: "Optional." },
      publication: { label: "Where should it be published?" },
      publicNoticeDistrict: { label: "District" },
    },
    bciAcknowledged: "I have read and agree to the Bar Council of India notice.",
    advocateReviewAcknowledged: "I understand the notice is issued only after an advocate reviews it and I approve the final text.",
    issueArea: {
      property_land: "Property or land",
      family_matrimonial: "Family or marriage",
      tenancy_rent: "Tenancy or rent",
      money_recovery_cheque: "Money recovery or cheque",
      consumer: "Consumer matter",
      employment_service: "Job or service matter",
      documents_registration: "Documents or registration",
      succession_inheritance: "Succession or inheritance",
      criminal_procedure_info: "Criminal procedure (information only)",
      nri_matters: "NRI matters",
      other: "Something else",
    },
    urgency: { routine: "Not urgent", within_week: "Within a week", deadline_soon: "There is a deadline soon" },
    consultationMode: { in_person: "In person", phone: "By phone", video: "By video call" },
    matterStage: {
      pre_litigation: "Before going to court",
      case_filed: "A case is filed",
      appeal: "An appeal",
      documentation_only: "Documents only",
    },
    forum: {
      district_court: "District court",
      high_court_telangana: "High Court of Telangana",
      consumer_commission: "Consumer commission",
      revenue_authority: "Revenue authority",
      tribunal: "Tribunal",
      not_sure: "I am not sure",
    },
    noticeKind: { legal_notice: "Legal notice", public_notice: "Public notice" },
    legalNoticeTopic: {
      money_recovery: "Money recovery",
      cheque_dishonour: "Dishonoured cheque",
      tenancy_eviction: "Tenancy or eviction",
      consumer_complaint: "Consumer complaint",
      breach_of_contract: "Breach of contract",
      property_dispute: "Property dispute",
      other: "Something else",
    },
    publicNoticeTopic: {
      name_change: "Change of name",
      lost_document: "Lost document",
      property_title_objection: "Objection about property title",
      partnership_change: "Change in a partnership",
      other: "Something else",
    },
    recipientType: { individual: "A person", business: "A business", government_body: "A government body" },
    publication: {
      telugu_daily: "A Telugu daily",
      english_daily: "An English daily",
      both: "Both",
      advise_me: "Advise me",
    },
  },

  pan: {
    fields: {
      requestType: { label: "What do you need?" },
      applicantType: { label: "Who is the PAN for?" },
      businessType: { label: "Type of business" },
      detailsToCorrect: {
        label: "Which details need correcting?",
        hint: "Choose all that apply. We tell you which proof each one needs.",
      },
      notes: {
        label: "Anything else we should know?",
        hint: "Optional. Do not enter your PAN, Aadhaar number or any OTP.",
      },
    },
    requestType: { new_pan: "A new PAN", correction: "A correction to my PAN details" },
    applicantType: { individual: "An individual", business: "A business" },
    businessType: {
      company: "Company",
      firm_llp: "Partnership firm or LLP",
      trust: "Trust",
      huf: "Hindu Undivided Family (HUF)",
      society_association: "Society or association",
      other: "Something else",
    },
    detailsToCorrect: {
      name: "Name",
      dob_or_registration: "Date of birth or date of registration",
      fathers_name: "Father\u2019s name",
      address: "Address",
      photo_signature: "Photo or signature",
      contact_details: "Mobile number or email",
    },
    guidanceNote:
      "We provide support and guidance for NSDL (Protean) PAN applications. Any OTP or e-Sign step is completed by you on the NSDL (Protean) site. We never ask for your OTP, Aadhaar number or PAN number.",
  },

  success: {
    heading: "We have received your request",
    bodyTemplate: "Your reference number is {ref}. Please keep it for any follow-up.",
    duplicateTemplate: "We already have this request. Your reference number is {ref}.",
    nextSteps:
      "We will call you back during support hours (Monday to Saturday, 10:00 AM to 9:00 PM IST): a phone call in India, or a WhatsApp call or message if you live abroad. Secure online payment via Razorpay link sent after consultation and scope confirmation. Soft copy shared online; hard copy dispatched via India Speed Post or courier (delivery charges extra).",
    keepRef: "Keep this reference number for any follow-up.",
    newRequest: "Send another request",
    refLabel: "Your reference number",
    copyRef: "Copy reference",
    copiedRef: "Copied",
    whatNextHeading: "What happens next",
    whatNext: [
      "We check your request and note the details you gave.",
      "We call you back to confirm the documents needed and the price, then send a secure Razorpay payment link to your email and mobile.",
      "Our team handles the work and delivers a soft copy by email or WhatsApp, and a hard copy by India Speed Post or courier.",
    ],
    officeHoursLabel: "Support hours",
    officeHours: "Monday to Saturday, 10:00 AM to 9:00 PM IST",
  },

  failure: {
    throttledTemplate: "You have sent several requests. Please wait about {minutes} minute(s) and try again.",
    turnstile: "Please complete the check again.",
    forbidden: "We could not verify this request. Please reload the page and try again.",
    invalid: "Some details need fixing. Please check the highlighted fields.",
    network: "We could not reach the server. Please check your connection and try again.",
    outdatedPage: "This page is out of date. Please reload it and try again.",
  },

  fallbackDialog: {
    heading: "We could not send your request",
    body: "Please copy this summary and email it to {email}, quoting {ref}.",
    bodyNoRef: "Please copy this summary and email it to {email}.",
    summaryLabel: "Your request summary",
    copy: "Copy summary",
    copied: "Copied",
    emailIt: "Email it to us",
    mailSubjectTemplate: "My request {ref}",
    close: "Close",
    restoredNote: "Your last request was not sent. Your summary is still saved in this tab.",
    restoredShow: "Show my summary",
  },

  turnstile: {
    label: "Security check",
    failed: "The security check could not load.",
    retry: "Try again",
    pending: "The security check is still running. Please wait a moment and send again.",
  },
} as const satisfies FormsDictionary;
