import { coreService } from "./core-service";
import { faqItem } from "./objects/faq-item";
import { feeLine } from "./objects/fee-line";
import { proofItem } from "./objects/proof-item";

// schema.types: coreService is the only document type; the rest are objects (docs/03 §2.4).
export const schemaTypes = [coreService, feeLine, proofItem, faqItem];
