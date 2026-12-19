import type { StructureResolver } from "sanity/structure";
import { common } from "../content/en/common";
import { SERVICE_KEYS, coreServiceDocId } from "../lib/domain/services/keys";
import { CORE_SERVICE_TYPE } from "./constants";

// Desk structure (docs/03 §2.3): a single "8 Core Services" section with the 8 fixed documents
// in canonical SERVICE_KEYS order. No generic document-type lists, so there is no "create" pane.
// Item titles use the static service labels; Day 4 can switch them to SERVICES_FALLBACK titles.

export const structure: StructureResolver = (S) =>
  S.list()
    .id("root")
    .title("Telangana e-Notary")
    .items([
      S.listItem()
        .id("core-services")
        .title("8 Core Services")
        .child(
          S.list()
            .id("core-services-list")
            .title("8 Core Services")
            .items(
              SERVICE_KEYS.map((key, i) =>
                S.listItem()
                  .id(key)
                  .title(`${i + 1}. ${common.serviceLabels[key]}`)
                  .schemaType(CORE_SERVICE_TYPE)
                  .child(S.document().schemaType(CORE_SERVICE_TYPE).documentId(coreServiceDocId(key))),
              ),
            ),
        ),
    ]);
