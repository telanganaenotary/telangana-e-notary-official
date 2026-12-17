import type { DocumentActionsResolver, NewDocumentOptionsResolver } from "sanity";
import { CORE_SERVICE_TYPE, GUARDED_ACTIONS } from "../constants";

// Studio guards (docs/03 §2.4). UI-only by nature: the repository merge (Day 4) still always
// yields 8 services from the typed fallback if a guard is bypassed through the API.

/** coreService documents cannot be deleted, duplicated or unpublished. */
export const guardedActions: DocumentActionsResolver = (prev, ctx) =>
  ctx.schemaType === CORE_SERVICE_TYPE ? prev.filter((a) => !(a.action && GUARDED_ACTIONS.has(a.action))) : prev;

/** No new core services: the 8 fixed IDs are the only ones. */
export const guardedNewDocumentOptions: NewDocumentOptionsResolver = (prev) =>
  prev.filter((t) => t.templateId !== CORE_SERVICE_TYPE);
