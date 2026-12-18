import { Alert } from "@/components/ui/alert";
import type { ServicesStaticDictionary } from "@/lib/i18n/types";

// PausedNotice (docs/03 §3): shown in place of the enquiry form when the owner pauses a service in
// the CMS. The page stays HTTP 200 and indexable. Uses the CMS `pausedMessage` when present, else
// the static default.

interface PausedNoticeProps {
  message?: string;
  dict: ServicesStaticDictionary["ui"]["paused"];
}

export function PausedNotice({ message, dict }: PausedNoticeProps) {
  return (
    <Alert tone="notice" title={dict.title}>
      <p>{message?.trim() ? message : dict.defaultMessage}</p>
    </Alert>
  );
}
