interface FixFirstLogoProps {
  className?: string;
}

/**
 * FixFirst diagnostic mark: a magnifying lens ("investigate first")
 * paired with a verification check ("verified fix").
 */
export function FixFirstLogo({ className = "h-8 w-8" }: FixFirstLogoProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect width="32" height="32" rx="9" fill="#1D4ED8" />
      <rect
        x="0.75"
        y="0.75"
        width="30.5"
        height="30.5"
        rx="8.25"
        stroke="#FFFFFF"
        strokeOpacity="0.16"
        strokeWidth="1.5"
      />
      <circle cx="14.2" cy="14.2" r="6.4" stroke="#FFFFFF" strokeWidth="2.4" />
      <path
        d="M19 19l5.2 5.2"
        stroke="#FFFFFF"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path
        d="M11.4 14.3l2 2 3.9-4.1"
        stroke="#93C5FD"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
