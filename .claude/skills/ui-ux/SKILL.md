---
name: ui-ux
description: Use for any Alghalib visual or interaction work - screens, components, colors, typography, spacing, icons, RTL/LTR layout, status badges, forms, empty/loading/error states, the printable repair report, and accessibility. It holds the owner's approved design system (the mechanic screens mockup, 2026-12-18) and is the reference for both the React web app and the Flutter mobile app.
---

# UI/UX - Alghalib design system

The owner approved a mockup of six mechanic screens (login, orders, new order, order details,
PDF report preview, my account). Every screen, web or Flutter, uses the tokens and patterns below.
Do not invent new colors, radii or font sizes: extend this file first if something is missing.

## When to use / not use
- **Use:** building or restyling a page or component, choosing a color or icon, laying out a form,
  status display, RTL issues, the report print layout, accessibility review.
- **Don't use for:** data fetching and state (`react-frontend`), API shape (`nodejs-backend`).

## Tokens

### Colors
| Token | Hex | Use |
|---|---|---|
| `primary` | `#151515` | primary buttons, brand tile, avatar, report header rule |
| `on-primary` | `#FFFFFF` | text on primary |
| `secondary` | `#68745A` | selected filter chip, secondary action buttons, role pill |
| `on-secondary` | `#FFFFFF` | text on secondary |
| `gold` | `#C5A253` | accent: icons on primary, focus ring, active nav icon |
| `surface` | `#F4F2ED` | page background, read-only fields, plate chips |
| `on-surface` | `#151515` | main text |
| `surface-container` | `#FFFFFF` | cards, inputs, bars |
| `on-surface-variant` | `#666666` | secondary text, placeholders, inactive icons |
| `outline` | `#E8E8E5` | borders and dividers |
| `error` | `#B3362B` | required star, destructive text, field errors |
| `status-draft` / `-bg` | `#B86E14` / `#FBF0E1` | `pending` |
| `status-progress` / `-bg` | `#2F6690` / `#E6EFF6` | `in_progress` |
| `status-completed` / `-bg` | `#2E7D4F` / `#E4F2EA` | `completed`, WhatsApp link |
| `status-cancelled` / `-bg` | `#B3362B` / `#F8E6E4` | `cancelled`, logout button background |

### Radius, spacing, shadows
- Radius: `DEFAULT`/`md` 12px (inputs, buttons), `lg` 16px (cards), `xl` 24px (sheets/frames), `full` (chips, badges, FAB, avatars).
- Spacing scale: `xs` 4, `sm` 8, `md` 12, `lg` 16, `xl` 20, `2xl` 24, `3xl` 32 (px). Screen padding `px-lg`; gaps between cards `gap-md`; between sections `gap-lg`/`gap-xl`.
- Card shadow `0 1px 3px rgba(21,21,21,0.06)`; floating (FAB, report sheet) `0 8px 24px rgba(21,21,21,0.12)`.

### Typography (Cairo, all weights 400/600/700)
| Token | Size / line | Weight | Use |
|---|---|---|---|
| `display` | 28 / 40 | 700 | app name on login |
| `h1` | 22 / 32 | 700 | screen greeting, page title |
| `h2` | 18 / 28 | 700 | app bar title, order number |
| `title` | 16 / 24 | 600 | card titles, section titles |
| `body` | 14 / 22 | 400 | body text, inputs |
| `label` | 14 / 20 | 600 | field labels, chips, values |
| `caption` | 12 / 18 | 400 | meta, badges, nav labels |
| `button` | 15 / 22 | 600 | buttons |

### Motion
- State change 120ms `ease-out`; surface enter 240ms `cubic-bezier(0.2,0,0,1)`; exit 160ms `cubic-bezier(0.3,0,1,1)`.
- Respect `prefers-reduced-motion`: no transforms, opacity only.

### Tailwind v4 theme (frontend/src/styles/app.css)
```css
@import "tailwindcss";
@theme {
  --color-primary: #151515;  --color-on-primary: #fff;
  --color-secondary: #68745A; --color-on-secondary: #fff;
  --color-gold: #C5A253;
  --color-surface: #F4F2ED;  --color-on-surface: #151515;
  --color-surface-container: #fff; --color-on-surface-variant: #666;
  --color-outline: #E8E8E5;  --color-error: #B3362B; --color-on-error: #fff;
  --color-status-draft: #B86E14;     --color-status-draft-bg: #FBF0E1;
  --color-status-progress: #2F6690;  --color-status-progress-bg: #E6EFF6;
  --color-status-completed: #2E7D4F; --color-status-completed-bg: #E4F2EA;
  --color-status-cancelled: #B3362B; --color-status-cancelled-bg: #F8E6E4;
  --radius: 12px; --radius-md: 12px; --radius-lg: 16px; --radius-xl: 24px;
  --spacing-xs: 4px; --spacing-sm: 8px; --spacing-md: 12px; --spacing-lg: 16px;
  --spacing-xl: 20px; --spacing-2xl: 24px; --spacing-3xl: 32px;
  --font-sans: "Cairo", system-ui, sans-serif;
  --text-display: 28px; --text-display--line-height: 40px;
  --text-h1: 22px; --text-h1--line-height: 32px;
  --text-h2: 18px; --text-h2--line-height: 28px;
  --text-title: 16px; --text-title--line-height: 24px;
  --text-body: 14px; --text-body--line-height: 22px;
  --text-label: 14px; --text-label--line-height: 20px;
  --text-caption: 12px; --text-caption--line-height: 18px;
  --text-button: 15px; --text-button--line-height: 22px;
}
```
Fonts and icons are **self-hosted**: no Google Fonts or Tailwind CDN, because the server's CSP
allows scripts from `'self'` only, and the workshop network may be poor.
- **Fonts:** `@fontsource/cairo`.
- **Icons:** inline SVG paths generated from `@material-symbols/svg-400` by `npm run icons -w frontend`
  into `components/icons.generated.js`. An icon font weighs about 4 MB; the SVG paths about 35 KB.

**Pitfall: `max-w-*` and the spacing names.** In Tailwind v4, `max-w-md`, `max-w-lg`, `max-w-xl`
and the like resolve to `--spacing-*` first, so `max-w-md` becomes 12px and the layout collapses.
Widths use the named container tokens in `app.css` instead:

| Token | Width |
|---|---|
| `--container-form` | 28rem |
| `--container-dialog` | 32rem |
| `--container-nav` | 36rem |
| `--container-page` | 42rem |
| `--container-sheet` | 48rem |

These give `max-w-form`, `max-w-dialog`, `max-w-nav`, `max-w-page` and `max-w-sheet`. `max-w-6xl` is
safe, because no spacing token has that name.

**Screenshots of RTL pages:** headless Chrome with `captureBeyondViewport: true` shifts an RTL page
sideways, so the side nav seems to vanish. Check layout with `getBoundingClientRect` or a viewport-only
capture before "fixing" it.

## Icons
Material Symbols Outlined, 20px in fields/buttons, 24px in bars/nav, `aria-hidden="true"` always;
the accessible name lives on the button (`aria-label`). Filled variant (`FILL 1`) only for the
active nav tab. Names used: `car_repair` (brand), `search`, `add`, `add_circle`, `assignment`,
`person`, `edit`, `delete`, `lock`, `chat` (WhatsApp), `share`, `print`, `picture_as_pdf`,
`visibility` / `visibility_off`, `chevron_left`, `arrow_forward` (back), `more_vert`,
`lock_reset`, `info`, `logout`, `group` (employees), `settings`.

## Direction (RTL first, LTR supported)
- `<html lang dir>` follows the chosen language (ar → `rtl`, en → `ltr`).
- Use logical utilities only: `ps-/pe-`, `ms-/me-`, `start-/end-`, `text-start`. Never `pl-/pr-/left-/right-` for layout.
- **LTR islands** for values that must not reorder: order numbers, plates, phone numbers, usernames, versions:
  `dir="ltr"` + `[unicode-bidi:isolate]` + `tabular-nums`.
- Direction-aware icons: back = `arrow_forward` in RTL, `arrow_back` in LTR; "go to" = `chevron_left` in RTL, `chevron_right` in LTR. Use a helper, not hard-coded names.
- Inputs that hold LTR data (username, password, plate, phone) are `dir="ltr"` with `text-left`.

## Components
- **Button primary:** `min-h-[48px] rounded-md bg-primary text-on-primary font-button`, hover `opacity-90`, active `scale-[0.98]`, focus `ring-2 ring-gold ring-offset-2`. Icon inside is gold.
- **Button secondary:** `bg-surface-container border border-outline text-on-surface`; secondary-filled: `bg-secondary text-on-secondary`.
- **Button destructive:** `bg-status-cancelled-bg text-error border border-error/20`.
- **FAB:** pill `rounded-full bg-primary`, gold `add` icon + label "إضافة طلب", sticky above the bottom nav (`bottom-[76px]`), end-aligned.
- **Input field:** label above (`font-label`, red `*` when required), `min-h-[48px] rounded-md border-outline bg-surface-container px-lg`, focus `border-gold ring-1 ring-gold`. Error: `border-error`, message below in `caption text-error`, `aria-invalid` + `aria-describedby`.
- **Search field:** leading `search` icon at the start edge, placeholder "ابحث بالمركبة، اللوحة، المالك، أو رقم الطلب".
- **Read-only field:** `bg-surface text-on-surface-variant` + `lock` icon.
- **Saudi phone field:** LTR group, fixed `+966` prefix cell (`bg-surface border-e`), input `inputmode="numeric"` placeholder `5X XXX XXXX`, hint "يبدأ بـ 5 ويتكون من 9 أرقام".
- **Textarea:** counter at the end of the label row (`86 / 500`), `tabular-nums`.
- **Password field:** show/hide toggle button (48px, `visibility_off`/`visibility`, `aria-label`).
- **Filter chips:** `role="tablist"`, horizontal scroll, `min-h-[40px] rounded-full`; selected `bg-secondary text-on-secondary`, others `bg-surface-container border-outline text-on-surface-variant`.
- **Status badge:** `rounded-full px-md py-xs font-label text-caption` in the status colors, with a 6px dot. Text always present (never color only).
- **Order card (interactive):** whole card is a link; header = vehicle (`title`) + "رقم الطلب: WS-…" (`caption`) + badge; footer row after a top border = owner, plate chip (`bg-surface border rounded-md`), "N بنود" + chevron.
- **Item card (action):** title (`title`), description (`body on-surface-variant`), edit / delete icon buttons (36px, delete in `text-error`). In details the items are numbered "1. …".
- **Top app bar:** sticky, `bg-surface-container border-b`, back button 48px, title `h2`, optional trailing action or status badge.
- **Bottom navigation:** sticky, 3 tabs for mechanic (الطلبات، طلب جديد، حسابي), 4 for admin (الطلبات، الموظفون، الإعدادات، حسابي); active tab gold filled icon + `aria-current="page"`.
- **Stat tiles:** 3-column grid, number `h1 tabular-nums` (in-progress in `status-progress`, completed in `status-completed`), caption label.
- **List rows (account):** `min-h-[56px]`, icon + title, trailing chevron or value, `divide-y divide-outline` in one card.
- **Avatar:** circle `bg-primary text-on-primary` with the initials of the first two name words ("م ع").
- **Confirm dialog:** for delete item, delete order, cancel order, deactivate user, logout is not confirmed.

## Screens (mechanic; admin reuses the same patterns)
1. **Login:** brand tile (64px primary, gold `car_repair`), "الغالب", "مرحباً بعودتك، سجل الدخول للمتابعة"; card with username, password (toggle), "تذكرني على هذا الجهاز", primary "تسجيل الدخول"; footer "لا تملك حساباً؟ تواصل مع مشرف الورشة". No sign-up.
2. **Orders:** greeting by time of day ("صباح الخير / مساء الخير، {first name}"), "لديك N طلباً مسجلاً", avatar; search; status chips (الكل، مسودة، قيد التنفيذ، مكتمل، ملغى); cards; FAB; bottom nav.
3. **New order:** app bar "طلب جديد" + draft badge; section "بيانات المركبة والمالك" (order number read-only "يُولَّد تلقائياً"; vehicle, plate, owner, WhatsApp, description ≤ 500); section "بنود الصيانة" with "إضافة بند" and item cards; sticky footer: "حفظ الطلب" (2/3) + "إلغاء" (1/3).
4. **Order details:** header card (number, badge, created at, mechanic), vehicle & owner (WhatsApp as green link), description, items "(N)" with add/edit, status actions, then "إنشاء تقرير PDF" (primary, gold icon) and a 3-button row: مشاركة، واتساب، طباعة.
5. **Report preview:** A4 sheet: workshop name, address, phone (from settings), brand tile; "تقرير فحص وصيانة" + number + date; vehicle/plate/owner/WhatsApp grid; description; numbered items table (# | البند والوصف); footer with mechanic and a signature line "توقيع الفني / المشرف". Sticky actions: مشاركة (primary), واتساب (secondary), طباعة.
6. **My account:** identity card (avatar, name, role pill, `@username`), stats (إجمالي طلباتي، قيد التنفيذ، مكتملة), rows (تغيير كلمة المرور، اللغة، إصدار التطبيق), destructive "تسجيل الخروج".

## Status names
| API | Arabic | English |
|---|---|---|
| `pending` | مسودة | Draft |
| `in_progress` | قيد التنفيذ | In progress |
| `completed` | مكتمل | Completed |
| `cancelled` | ملغى | Cancelled |

## States and feedback
- Loading: skeleton cards (same size as real cards), never a blank screen; buttons show a spinner and stay the same width while submitting, and are disabled to prevent double submits.
- Empty: icon + one sentence + the next action ("لا توجد طلبات بعد" + "إضافة طلب").
- Errors: field errors under the field (from the API `errors[]`); general errors in an alert at the top of the form; network failure says so and offers retry.
- A disabled action explains why next to it (e.g. "أضف بنداً واحداً على الأقل لإكمال الطلب").
- Success after save: short toast, then navigate (create → details).

## Layout and responsiveness
- Mobile first at 390px; content max width 640px for mechanic screens, centered on larger screens.
- Admin on ≥1024px: side navigation instead of the bottom bar, tables for orders and employees; on mobile it falls back to cards and the bottom bar.
- Touch targets ≥ 48px (icon buttons in cards may be 36px when spaced).

## Print (report)
- `@media print`: hide bars/buttons, white background, A4 margins 12mm, no shadows, keep the table rows unbroken (`break-inside: avoid`). "حفظ PDF" uses the browser's print dialog.

## Accessibility
- Every icon-only button has `aria-label`; decorative icons `aria-hidden`.
- Visible focus ring (gold) on every interactive element; keyboard reaches everything in order.
- Contrast: body text `on-surface` on `surface` and `surface-container`; never put `on-surface-variant` text on `outline`.
- Forms: `<label>` wraps or references each input; required fields marked with `*` and `aria-required`.

## Flutter
The mobile app uses the same tokens (a `ThemeData` with these colors, Cairo, 12/16/24 radii, 48px
targets), the same status names and colors, and the same screen structure. Keep this file the source
of truth and tell the mobile developer when a token changes.

## Done checklist
- [ ] Only tokens from this file; no raw hex or px outside the theme.
- [ ] Works in Arabic (RTL) and English (LTR); numbers, plates and phones are LTR islands.
- [ ] Loading, empty and error states exist; disabled actions explain why.
- [ ] Keyboard and screen-reader pass: labels, focus ring, `aria-label` on icon buttons.
- [ ] Checked at 390px and at desktop width; report checked in print preview.
