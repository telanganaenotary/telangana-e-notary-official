// Brand seal (docs/02 §3, docs/11 D3): inline SVG copied from public/brand/logo-mark.svg. Zero JS.
// Crimson appears only here (docs/11 D5). Never recolour it or add emblem motifs.
//
// Decorative by default (aria-hidden), for use next to text that already names the brand.
// Pass `label` when the seal stands alone and must be announced.
// The viewBox is cropped to the outer ring (4..196) so the seal fills its box.

interface SealProps {
  className?: string;
  label?: string;
}

export function Seal({ className = "size-10", label }: SealProps) {
  const a11y = label ? { role: "img", "aria-label": label } : { "aria-hidden": true };
  return (
    <svg viewBox="4 4 192 192" focusable="false" className={className} {...a11y}>
      <circle cx="100" cy="100" r="96" className="fill-seal" />
      <g fill="none" stroke="#fff">
        <circle cx="100" cy="100" r="85" strokeWidth="3.5" />
        <circle cx="100" cy="100" r="78" strokeWidth="2" />
        <path d="M51 64C66 64 78 55 100 55C122 55 134 64 149 64" strokeWidth="4.5" strokeLinecap="round" />
        <path d="M53 66 35 113M53 66V113M53 66 71 113M147 66 129 113M147 66V113M147 66 165 113" strokeWidth="2.4" strokeLinecap="round" />
      </g>
      <g fill="#fff">
        <path d="M100 38C102.5 44 105 48 104 53L100 56 96 53C95 48 97.5 44 100 38Z" />
        <circle cx="100" cy="60" r="4.5" />
        <path d="M32 113H74C72 123 63 128 53 128 43 128 34 123 32 113ZM126 113H168C166 123 157 128 147 128 137 128 128 123 126 113Z" />
        <rect x="76" y="66" width="48" height="6" rx="2" />
        <rect x="81" y="74" width="38" height="4.5" rx="1.5" />
        <rect x="83" y="81" width="5.5" height="60.5" rx="1.5" />
        <rect x="92.5" y="81" width="5.5" height="60.5" rx="1.5" />
        <rect x="102" y="81" width="5.5" height="60.5" rx="1.5" />
        <rect x="111.5" y="81" width="5.5" height="60.5" rx="1.5" />
        <rect x="81" y="144" width="38" height="4.5" rx="1.5" />
        <rect x="76" y="150.5" width="48" height="5" rx="2" />
        <rect x="70" y="157.5" width="60" height="5.5" rx="2" />
      </g>
    </svg>
  );
}
