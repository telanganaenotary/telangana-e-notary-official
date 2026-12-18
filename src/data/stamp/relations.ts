// Relation and gender options on the vendor screen (docs/03 section 8).

// TODO(T2.1): verify verbatim labels against owner portal dropdown screenshots
export const RELATIONS = [
  { id: "son_of", label: "S/o" },
  { id: "daughter_of", label: "D/o" },
  { id: "wife_of", label: "W/o" },
  { id: "husband_of", label: "H/o" },
  { id: "care_of", label: "C/o" },
] as const satisfies readonly { id: string; label: string }[];

export const RELATION_IDS = ["son_of", "daughter_of", "wife_of", "husband_of", "care_of"] as const;
export type RelationId = (typeof RELATION_IDS)[number];

// TODO(T2.1): verify verbatim labels against owner portal dropdown screenshots
export const GENDERS = [
  { id: "male", label: "Male" },
  { id: "female", label: "Female" },
  { id: "other", label: "Other" },
] as const satisfies readonly { id: string; label: string }[];

export const GENDER_IDS = ["male", "female", "other"] as const;
export type GenderId = (typeof GENDER_IDS)[number];
