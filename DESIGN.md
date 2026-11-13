---
name: Setara
version: 1.0
updated: 2026-11-13
direction: "B · Mesra — calm and trustworthy, with soft rounded geometry and a friendly tone"
shadcn:
  style: luma        # rounded geometry, soft elevation, pill buttons
  base: base         # Base UI primitives
  iconLibrary: lucide
reference: https://claude.ai/artifact/9eTEK4d42wMLJaAwCM96N6   # chosen mockup: direction B, ink primary, amber unpaid

colors:
  light:
    background: "#f7f6f3"          # canvas, very slightly warm
    foreground: "#14161a"          # ink text
    card: "#ffffff"
    card-foreground: "#14161a"
    popover: "#ffffff"
    popover-foreground: "#14161a"
    primary: "#17191d"             # ink — primary actions only
    primary-foreground: "#ffffff"
    primary-soft: "color-mix(in srgb, #17191d 9%, #ffffff)"   # tinted hero card
    secondary: "#efeee9"
    secondary-foreground: "#14161a"
    muted: "#efeee9"
    muted-foreground: "#636b77"
    accent: "#efeee9"              # ghost hover, active tab wash
    accent-foreground: "#14161a"
    border: "#e5e3dd"
    input: "#dcd9d2"
    ring: "#17191d"
    destructive: "#c62828"
    status-paid: "#15803d"         # icon
    status-paid-fg: "#166534"      # text on tint
    status-paid-bg: "#e3f5e9"
    status-unpaid: "#b45309"       # amber icon
    status-unpaid-fg: "#92400e"
    status-unpaid-bg: "#fdf2e1"
    status-overdue: "#c62828"
    status-overdue-fg: "#a51d1d"
    status-overdue-bg: "#fdecec"
    status-pending: "#8a919c"      # "Menunggu jumlah"
    status-pending-fg: "#5b6470"
    status-pending-bg: "#f1f0ec"
    status-icon-ink: "#ffffff"     # glyph drawn inside filled status icons
    late-marker: "#3f444c"         # clock badge on a paid-late cell
  dark:
    background: "#131210"
    foreground: "#eceef2"
    card: "#1c1b18"
    card-foreground: "#eceef2"
    popover: "#1c1b18"
    popover-foreground: "#eceef2"
    primary: "#f2f3f5"
    primary-foreground: "#111214"
    primary-soft: "color-mix(in srgb, #f2f3f5 8%, #1c1b18)"
    secondary: "#26241f"
    secondary-foreground: "#eceef2"
    muted: "#26241f"
    muted-foreground: "#9aa1ac"
    accent: "#26241f"
    accent-foreground: "#eceef2"
    border: "#2d2b27"
    input: "#37342f"
    ring: "#f2f3f5"
    destructive: "#f87171"
    status-paid: "#4ade80"
    status-paid-fg: "#86efac"
    status-paid-bg: "#11291b"
    status-unpaid: "#fbbf24"
    status-unpaid-fg: "#fcd34d"
    status-unpaid-bg: "#2b2110"
    status-overdue: "#f87171"
    status-overdue-fg: "#fca5a5"
    status-overdue-bg: "#2e1515"
    status-pending: "#6f7783"
    status-pending-fg: "#9aa1ac"
    status-pending-bg: "#1f1e1b"
    status-icon-ink: "#131210"
    late-marker: "#c9ced6"
  occupant:                        # avatar fills, assigned by join order; white initials pass 4.5:1
    - "#2f6fd6"
    - "#b4532a"
    - "#7a4cc2"
    - "#0f7a52"
    - "#c2417a"
    - "#5b6b2a"
    - "#1f7f8f"
    - "#8a5a12"

typography:
  family:
    sans: "Geist"                  # already loaded via next/font in src/app/layout.tsx
    mono: "Geist Mono"             # rarely used; usernames in admin screens
    fallback: "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
  numerals: tabular-nums           # every money amount and count
  scale:
    display:  { size: 40px, weight: 700, lineHeight: 1.05, tracking: -0.03em }   # outstanding total
    title:    { size: 22px, weight: 650, lineHeight: 1.2,  tracking: -0.01em }   # screen title / greeting
    heading:  { size: 17px, weight: 650, lineHeight: 1.3,  tracking: -0.01em }   # card titles
    body:     { size: 16px, weight: 400, lineHeight: 1.5 }
    body-strong: { size: 16px, weight: 600, lineHeight: 1.4 }
    small:    { size: 14px, weight: 400, lineHeight: 1.45 }
    caption:  { size: 12px, weight: 500, lineHeight: 1.35 }                     # meta, matrix headers; floor
    amount:   { size: 16px, weight: 600, lineHeight: 1.3, numerals: tabular-nums }

rounded:
  card: 24px
  item: 16px          # bill rows, list items inside a card
  cell: 12px          # matrix cells
  input: 14px
  sheet: 28px         # top corners of the bottom drawer
  button: 9999px      # pill
  badge: 9999px
  avatar: 9999px

spacing:
  unit: 4px
  scale: [4, 8, 12, 16, 20, 24, 32, 40]
  gutter: 16px        # screen side padding (plus safe-area inset)
  card-padding: 20px
  stack-gap: 16px     # between cards on a screen
  list-gap: 8px       # between bill rows

elevation:
  light:
    card: "0 1px 2px rgb(0 0 0 / 0.05), 0 8px 24px -16px rgb(0 0 0 / 0.25)"
    sheet: "0 -8px 32px -12px rgb(0 0 0 / 0.25)"
    tabbar: "0 -1px 0 #e5e3dd"
  dark:
    card: "none"        # dark mode separates by surface tone + 1px border instead
    sheet: "0 -1px 0 #2d2b27"
    tabbar: "0 -1px 0 #2d2b27"

controls:
  button-height: 52px     # primary CTA
  button-height-sm: 40px  # secondary/inline actions
  input-height: 48px
  icon-button: 44px
  min-touch-target: 44px
  matrix-cell: { width: 38px, height: 34px }

components:
  button-primary:   { bg: "{colors.primary}", fg: "{colors.primary-foreground}", height: "{controls.button-height}", radius: "{rounded.button}", weight: 600 }
  button-secondary: { bg: "{colors.card}", fg: "{colors.foreground}", border: "1px {colors.border}", height: "{controls.button-height-sm}", radius: "{rounded.button}" }
  button-ghost:     { bg: transparent, hover: "{colors.accent}", radius: "{rounded.button}" }
  card:             { bg: "{colors.card}", radius: "{rounded.card}", padding: "{spacing.card-padding}", shadow: "{elevation.card}" }
  card-hero:        { bg: "{colors.primary-soft}", radius: "{rounded.card}", padding: "{spacing.card-padding}" }
  bill-row:         { bg: "{colors.card}", radius: "{rounded.item}", padding: "10px 12px" }
  matrix-cell:      { size: "{controls.matrix-cell}", radius: "{rounded.cell}", bg: "status-*-bg", icon: "status-*" }
  status-badge:     { radius: "{rounded.badge}", bg: "status-*-bg", fg: "status-*-fg", icon: true, padding: "2px 10px 2px 6px", type: caption }
  input:            { height: "{controls.input-height}", radius: "{rounded.input}", border: "1px {colors.input}", fontSize: 16px }
  drawer:           { radius: "{rounded.sheet} {rounded.sheet} 0 0", bg: "{colors.popover}" }
  tabbar:           { bg: "{colors.card}", height: "64px + safe-area-inset-bottom", activeFg: "{colors.foreground}", inactiveFg: "{colors.muted-foreground}" }
  avatar:           { radius: "{rounded.avatar}", fill: "colors.occupant[join order]", fg: "#ffffff", weight: 700 }
---

# Setara — Design System

## Overview

Setara is used mostly on phones, as an installed PWA, by 7–8 housemates who share rent and utility bills. It handles money between friends, so it must feel **fair, clear and calm**: it should read like a tidy app, not like a debt collector. The chosen direction is **B · Mesra**: soft rounded cards, pill buttons, gently tinted status cells and a coloured avatar for each housemate, on a quiet near-white canvas with ink-black actions.

Two jobs set the hierarchy of every screen:

1. **"Apa saya perlu bayar?"** — the occupant's own outstanding total and next bill, answered in the first screenful.
2. **"Siapa dah bayar?"** — the shared house matrix, readable at a glance.

The visual reference is the mockup linked in the frontmatter (`reference`), direction B, with the ink primary and amber unpaid options selected.

## Colors

- **Ink is the only action colour.** `primary` (near-black, inverted in dark mode) is used for primary buttons, the active tab, focus rings and the user's own avatar. It is never used for status.
- **Saturated colour belongs to status.** Status colours are the loudest thing on screen, so they must not compete with a coloured brand accent.
- **Canvas is a very slightly warm off-white** (`#f7f6f3`), and cards are pure white. In dark mode the canvas is a warm near-black (`#131210`), cards are one step lighter, and borders replace shadows.
- **The hero card** (outstanding total) uses `primary-soft`, a 9% ink tint over the card colour.

### Status

| Status | Meaning | Icon | Colour |
|---|---|---|---|
| **Dibayar** | Payment reported by the occupant | Filled circle with a check | green `status-paid` |
| **Belum Bayar** | Not paid, deadline not reached | Empty ring | amber `status-unpaid` |
| **Lewat** | Not paid, deadline passed | Filled triangle with ! | red `status-overdue` |
| **Menunggu jumlah** | Variable bill whose amount hasn't been entered | Dashed ring with dots | grey `status-pending` |
| Paid late (marker) | *Dibayar*, but submitted after the deadline | Small clock badge, top-right of the cell | `late-marker` (neutral ink) |

Rules:
- Every status is shown with **icon + colour**, and **text** wherever there is room (badges, detail sheets). Matrix cells, which show only an icon, carry an `aria-label` such as "Abu, Air: Lewat".
- Use the `-fg` variant for status text on its `-bg` tint, and the plain variant for icons. Plain status colours are never used for body text on the canvas.
- The paid-late marker is deliberately **not** amber, so it never reads as "Belum Bayar".

### Occupant avatars

Each housemate gets a fixed avatar colour from `colors.occupant`, assigned by join order and kept for life. Avatars always show **initials** (via `AvatarFallback`); there are no photos in this release. The current user's own row and avatar are also marked with "(anda)".

## Typography

- **Geist Sans** everywhere. It is already loaded through `next/font` in `src/app/layout.tsx`. There is no second display face.
- **Tabular numerals** on every amount, count and date column.
- Body text is **16px**, and so is every input, which also stops iOS zooming into focused fields. The smallest text is **12px** (`caption`), used for matrix headers and meta lines.
- The **display** size (40px / 700) appears **once per screen**, for the outstanding total.

### Money and dates

- Money is formatted as `RM1,230.30`: no space, always two decimals, tabular numerals. The value is stored in sen and formatted only at display time.
- Short dates use Malay month abbreviations: `7 Nov`, `3 Ogo`, `25 Dis` (Jan, Feb, Mac, Apr, Mei, Jun, Jul, Ogo, Sep, Okt, Nov, Dis).
- Relative deadlines are written as "7 hari lagi", "Tamat hari ini" or "Lewat 6 hari".

## Layout

- **Mobile first, designed at 375px.** The screen gutter is 16px plus the safe-area inset. Cards stack with a 16px gap.
- **Bottom tab bar** with 4 tabs: `Utama` · `Rumah` · `Sejarah` · `Profil`. Admins get a fifth tab, `Urus`. The bar is fixed to the bottom with `safe-area-inset-bottom` padding, and content gets bottom padding equal to the bar's height.
- **Utama** (home), top to bottom: greeting and month → hero card (outstanding total, bill rows, primary "Bayar" button for the most urgent bill) → house matrix card → recent activity.
- **Rumah**: a month picker (`Select`) → collection summary → full matrix → per-bill cards with total, share, surplus and statement link.

### Payment matrix

- All 8 occupants × 4 bills fit at 375px **without horizontal scroll**: the name column takes 38% of the width, and each bill column holds a 38×34 cell.
- A cell is a tinted rounded square with the status icon. **Tapping a cell opens a `Drawer`** with the occupant, bill, amount, status, payment date and, only for the owner or an admin, the receipt.
- The current user's row is bold and labelled "(anda)".
- A footer row shows how many occupants have paid ("7/8"). A legend sits under the matrix.
- When a whole column is *Menunggu jumlah*, its cells show the pending icon and the footer shows "—".

## Elevation

- **Light mode**: cards use one soft shadow (`elevation.light.card`). Bill rows inside a card are flat; they are set apart by their own fill and radius.
- **Dark mode**: no shadows. Surfaces are separated by tone, with a 1px `border` where a card meets the canvas.
- The bottom drawer has a top shadow in light mode and a hairline in dark mode. Dialogs follow the shadcn defaults.

## Shapes

Radius scale: card 24, bill row 16, input 14, matrix cell 12, drawer top 28. Buttons, badges and avatars are fully round (pills or circles). Do not mix sharp corners into this system.

## Components

Map these onto shadcn/ui with the `luma` style. Restyle by editing `cva` variants, never by overriding colours with `className`.

| Need | Component | Notes |
|---|---|---|
| Primary action ("Bayar Sewa · RM150.00", "Hantar") | `Button` default | 52px pill, ink. **At most one per screen.** Pending state is `Spinner` + `disabled`. |
| Secondary action | `Button` `outline` / `secondary` | 40px pill. |
| Status label | `Badge` with new variants `paid`, `unpaid`, `overdue`, `pending` | Icon + text, tinted background. |
| Matrix | `Table` | Cells are buttons with an `aria-label`. |
| Cell detail, pay flow, receipt viewer | `Drawer` (bottom sheet) | Always has a `DrawerTitle`. |
| Destructive or irreversible admin action (reset payment) | `AlertDialog` | A reason field (`Textarea`) is required. |
| Forms | `FieldGroup` + `Field` + `FieldLabel` | 48px inputs, 16px text. Amounts use `inputMode="decimal"` with an "RM" `InputGroupAddon`. |
| Receipt upload | `Field` with a file input + preview | Shows the image or PDF name and size. Error messages appear under the field. |
| Month switcher | `Select` | |
| Notifications | `toast` (Base UI) for confirmations; a list for the in-app inbox | |
| Loading | `Skeleton` | Matches the card and row shapes. |
| Nothing to show | `Empty` | For example, "Semua bil bulan ini dah dibayar". |
| Offline banner | `Alert` | Copy: "Tiada sambungan internet". Never suggest payments are queued for later; they need a connection (PRD §16). |
| Avatars | `Avatar` + `AvatarFallback` | Initials on the occupant colour. |

### Voice and copy (Malay)

- Friendly and direct. Address the user by first name ("Hai, Amin") and as "anda" in labels.
- State facts and never scold: "Lewat 6 hari", not "Anda gagal membayar".
- Buttons say exactly what happens: "Bayar Sewa · RM150.00", "Hantar resit", "Set semula bayaran".
- *Dibayar* never implies bank verification. Don't use "disahkan" or "verified" for self-reported payments.
- Show the surplus as a neutral note: "Lebihan RM0.75 masuk akaun rumah".

## Motion

- Subtle only: 150–200ms colour and opacity transitions, 250ms for the drawer, with exits faster than entries.
- After a payment is submitted, the cell or badge changes to *Dibayar* with a short fade and a toast ("Bayaran dihantar").
- Honour `prefers-reduced-motion`: drop transforms and keep instant state changes.

## Responsive

| Width | Layout |
|---|---|
| < 768px | Single column, bottom tab bar. |
| 768–1023px | Two columns on Utama (hero + bills \| matrix), bottom tab bar. |
| ≥ 1024px | The tab bar becomes a left `Sidebar` with the same items. Content is capped at 1080px and centred. |

There is never horizontal page scroll at any width. Touch targets are at least 44×44px.

## Do's and Don'ts

**Do**
- Use semantic tokens (`bg-primary`, `text-muted-foreground`, `bg-status-paid-bg`) for every colour.
- Pair every status with its icon, and with text where space allows.
- Keep one primary (ink) button per screen, for the most urgent bill.
- Use tabular numerals for every amount.
- Give every icon-only control an accessible label.
- Use `flex`/`grid` with `gap` for spacing.

**Don't**
- Never use green, or any status colour, for buttons, links or branding.
- Never use amber for anything other than *Belum Bayar*.
- Never convey status by colour alone.
- Don't write raw hex or Tailwind palette classes (`text-emerald-600`) in components, or manual `dark:` overrides.
- Don't use emoji as icons. Use lucide only.
- Don't use text below 12px, or inputs below 16px.
- Don't show another occupant's receipt thumbnail anywhere, including a blurred one.
- Don't use the display size more than once per screen.

## Known Gaps

Decisions not yet made. Ask before inventing these.
- **App icon and logo**: not designed. A placeholder ink tile with an "S" monogram is fine until then.
- **Admin (`Urus`) screens**: occupant management, bill configuration, recipient QR and the audit log follow this system, but have no mockup yet.
- **Desktop layouts** beyond the column rules above have not been reviewed visually.
- **Dark mode** follows the system setting, with a manual override in Profil. The dark palette is specified but was not reviewed in the mockup; only light mode was.
- **Paid-late clock marker**: chosen after the mockup (replacing the amber dot) and not yet seen in a render.
- **Charts**: none planned. Collection progress is shown as counts and amounts, not graphs.
