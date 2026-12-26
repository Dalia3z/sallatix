import type { ComponentType, ReactNode, SVGProps } from "react";

/**
 * The storefront's icon set.
 *
 * Drawn here rather than pulled from a library: one 24px grid, one 1.5px
 * stroke, one set of caps and joins, so a truck and a shopping bag sit on the
 * same optical weight. Nothing is filled, nothing is two-tone, and no emoji is
 * ever used as an icon.
 *
 * Every glyph is `aria-hidden`: an icon in this shop always sits next to the
 * word it stands for, and the word is what a screen reader reads. Where an icon
 * is the only content of a control, the control carries an aria-label.
 */

type IconProps = SVGProps<SVGSVGElement> & { strokeWidth?: number };

function Icon({ children, strokeWidth = 1.5, ...props }: IconProps & { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {children}
    </svg>
  );
}

/** Delivery: the parcel, the van, the promise. */
export function IconTruck(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="2" y="7.5" width="11" height="9" rx="1.5" />
      <path d="M13 10.75h3.4L20 14.2v2.3h-7" />
      <circle cx="6.5" cy="18.5" r="1.6" />
      <circle cx="16.5" cy="18.5" r="1.6" />
    </Icon>
  );
}

/** Cash on delivery: the note handed over at the door. */
export function IconCash(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="2.5" y="6.5" width="19" height="11" rx="2" />
      <circle cx="12" cy="12" r="2.6" />
      <path d="M6 12h.6M17.4 12h.6" />
    </Icon>
  );
}

/** Returns: the parcel that comes back. */
export function IconReturn(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M4 9h11a4.5 4.5 0 0 1 0 9H9.5" />
      <path d="M7.5 5.5 4 9l3.5 3.5" />
    </Icon>
  );
}

export function IconSearch(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="11" cy="11" r="6.5" />
      <path d="M15.8 15.8 20.5 20.5" />
    </Icon>
  );
}

export function IconBag(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M5.2 8h13.6l-1.1 11.1a2 2 0 0 1-2 1.9H8.3a2 2 0 0 1-2-1.9L5.2 8Z" />
      <path d="M9 8V6.4a3 3 0 0 1 6 0V8" />
    </Icon>
  );
}

export function IconUser(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="8.5" r="3.5" />
      <path d="M4.75 20a7.25 7.25 0 0 1 14.5 0" />
    </Icon>
  );
}

export function IconMenu(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M4 7.5h16M4 12h16M4 16.5h16" />
    </Icon>
  );
}

export function IconClose(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />
    </Icon>
  );
}

export function IconChevronRight(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M9.5 6l6 6-6 6" />
    </Icon>
  );
}

export function IconArrowRight(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M4 12h15" />
      <path d="M13 6l6 6-6 6" />
    </Icon>
  );
}

export function IconFilter(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M3.5 8h4.5M12.5 8h8M3.5 16h8M15.5 16h5" />
      <circle cx="10.25" cy="8" r="2.25" />
      <circle cx="13.75" cy="16" r="2.25" />
    </Icon>
  );
}

export function IconCheck(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M5 12.5 9.5 17 19 7" />
    </Icon>
  );
}

export function IconStar(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 3.6l2.6 5.4 5.9.8-4.3 4.1 1.1 5.9L12 17l-5.3 2.8 1.1-5.9L3.5 9.8l5.9-.8L12 3.6Z" />
    </Icon>
  );
}

/* ---- category glyphs ---------------------------------------------------- */

export function IconHouse(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M4 10.6 12 4l8 6.6V19a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19v-8.4Z" />
      <path d="M9.75 20.5v-5.75h4.5v5.75" />
    </Icon>
  );
}

export function IconPulse(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M2.5 12h3.4l2-5.2 3.4 10.4 2.4-5.2H21.5" />
    </Icon>
  );
}

export function IconPhone(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="7" y="2.5" width="10" height="19" rx="2.5" />
      <path d="M10.5 18.5h3" />
    </Icon>
  );
}

export function IconDumbbell(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M6.75 8v8M4.25 9.5v5M17.25 8v8M19.75 9.5v5M6.75 12h10.5" />
    </Icon>
  );
}

export function IconGamepad(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="2.5" y="7.75" width="19" height="10" rx="4.5" />
      <path d="M7.75 10.75v3.5M6 12.5h3.5" />
      <path d="M15.75 11.5h.01M18 13.75h.01" strokeWidth="2.2" />
    </Icon>
  );
}

export function IconWatch(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="5.25" />
      <path d="M9.4 7.1 9 3h6l-.4 4.1M9.4 16.9 9 21h6l-.4-4.1" />
      <path d="M12 9.75V12l1.6 1.1" />
    </Icon>
  );
}

export function IconBlocks(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="3.25" y="3.25" width="7.5" height="7.5" rx="1.5" />
      <rect x="13.25" y="13.25" width="7.5" height="7.5" rx="1.5" />
      <path d="M13.25 7h7.5M7 13.25v7.5" />
    </Icon>
  );
}

export function IconGrid(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="3.25" y="3.25" width="7.5" height="7.5" rx="1.5" />
      <rect x="13.25" y="3.25" width="7.5" height="7.5" rx="1.5" />
      <rect x="3.25" y="13.25" width="7.5" height="7.5" rx="1.5" />
      <rect x="13.25" y="13.25" width="7.5" height="7.5" rx="1.5" />
    </Icon>
  );
}

export function IconTag(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12.4 3.25H19.5a1.25 1.25 0 0 1 1.25 1.25v7.1L11 21.25 2.75 13 12.4 3.25Z" />
      <circle cx="16.6" cy="7.4" r="1.25" />
    </Icon>
  );
}

/**
 * The glyph for a catalogue category, chosen from the name the shop actually
 * uses. Matching is on a de-accented lowercase name so "Santé et bien-être"
 * and "sante" land on the same icon; the order of the tests matters, because
 * "Jeux et loisirs" and "Sport et loisirs" share a word.
 */
export function categoryGlyph(name: string): ComponentType<IconProps> {
  const key = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

  // Sport first: "Sport et loisirs" contains "loisirs", and the gamepad test
  // would otherwise claim it.
  if (/sport|fitness|muscu/.test(key)) return IconDumbbell;
  if (/jeux|jouet|loisir/.test(key)) return IconGamepad;
  if (/montre|accessoire/.test(key)) return IconWatch;
  if (/enfant|eveil|bebe|jouet/.test(key)) return IconBlocks;
  if (/sante|bien|soin|beaute|hygiene/.test(key)) return IconPulse;
  if (/maison|rangement|cuisine|deco|jardin/.test(key)) return IconHouse;
  if (/telephon|gadget|tech|informatique|electronique/.test(key)) return IconPhone;
  return IconTag;
}
