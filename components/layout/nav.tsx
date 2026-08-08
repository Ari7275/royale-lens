export type NavItem = {
  href: string;
  label: string;
  icon: "overview" | "battles" | "decks" | "matchups" | "progress" | "meta" | "system";
};

export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Overview", icon: "overview" },
  { href: "/battles", label: "Battles", icon: "battles" },
  { href: "/decks", label: "Decks", icon: "decks" },
  { href: "/matchups", label: "Matchups", icon: "matchups" },
  { href: "/progress", label: "Progress", icon: "progress" },
  { href: "/meta", label: "Meta", icon: "meta" },
  { href: "/system", label: "System", icon: "system" },
];

export function NavIcon({
  name,
  className,
}: {
  name: NavItem["icon"];
  className?: string;
}) {
  const props = {
    width: 18,
    height: 18,
    viewBox: "0 0 24 24",
    fill: "none" as const,
    className,
    "aria-hidden": true as const,
  };

  switch (name) {
    case "overview":
      return (
        <svg {...props}>
          <path
            d="M4 13h6V4H4v9Zm10 7h6V4h-6v16ZM4 20h6v-5H4v5Z"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "battles":
      return (
        <svg {...props}>
          <path
            d="M8 4v16M16 4v16M5 8h6M13 16h6"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
        </svg>
      );
    case "decks":
      return (
        <svg {...props}>
          <rect x="4" y="5" width="10" height="14" rx="2" stroke="currentColor" strokeWidth="1.75" />
          <rect x="10" y="5" width="10" height="14" rx="2" stroke="currentColor" strokeWidth="1.75" />
        </svg>
      );
    case "matchups":
      return (
        <svg {...props}>
          <circle cx="8" cy="12" r="3.5" stroke="currentColor" strokeWidth="1.75" />
          <circle cx="16" cy="12" r="3.5" stroke="currentColor" strokeWidth="1.75" />
        </svg>
      );
    case "progress":
      return (
        <svg {...props}>
          <path
            d="M4 17 9.5 11.5 13 15l7-8"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "meta":
      return (
        <svg {...props}>
          <path
            d="M12 4 4.5 8v8L12 20l7.5-4V8L12 4Z"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path d="M12 12 4.5 8M12 12l7.5-4M12 12v8" stroke="currentColor" strokeWidth="1.75" />
        </svg>
      );
    case "system":
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.75" />
          <path
            d="M12 3.5v2.2M12 18.3v2.2M3.5 12h2.2M18.3 12h2.2M5.8 5.8l1.6 1.6M16.6 16.6l1.6 1.6M5.8 18.2l1.6-1.6M16.6 7.4l1.6-1.6"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
        </svg>
      );
  }
}
