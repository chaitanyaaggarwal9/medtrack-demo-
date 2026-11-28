# MedTrack design notes

Direction: **Daylight sections**. One timeline runs from morning to night,
split into parts of the day like a pillbox (Morning, Afternoon, Evening,
Night). When a part of the day is all taken, it folds into one calm line.
Feel: calm, steady, kind. Light and dark mode follow the device setting.

**The one memorable thing:** the day folds up as you go. By evening you see
"all taken" lines, then the "now" line, then the doses still to take.

## Tokens (src/index.css, Tailwind v4 `@theme`)

| Token | Light | Dark | Use | Contrast (light / dark) |
|---|---|---|---|---|
| paper | #F5F7F6 | #111817 | page | |
| surface | #FFFFFF | #18211F | raised areas, inputs | |
| ink | #1C2B2A | #E8EEEC | text | 13.7 / 15.3 on paper |
| quiet | #52615F | #A3B1AE | secondary text | 6.0 / 8.1 on paper |
| line | #77847F | #6A7874 | input and checkbox borders | 3.6 / 3.9 (needs 3) |
| hairline | #DCE2E0 | #26312F | dividers only (decorative) | |
| accent | #0F5C55 | #5CC8B8 | actions, links, focus ring, "now" | button text 7.8 / 9.3 |
| taken | #1F7A4D | #5FD39A | taken doses (always with icon + words) | 4.9 / 9.7 on paper, 4.6 / 8.2 on taken-soft |
| error | #B42318 | #F97066 | real errors only | 6.1 / 6.5 on paper |

- Font: Atkinson Hyperlegible Next (self-hosted, @fontsource-variable), for
  everything. Times use `tabular-nums`.
- Type scale: 14 / 16 / 18 (body) / 20 / 24 / 32 / 48 px. Sentence case.
- Spacing: Tailwind's 4 px steps; mostly 8 / 16 / 24 / 40 / 64.
- Radius: `rounded-control` 6 px (inputs, buttons), `rounded-panel` 16 px
  (folded sections, dialogs, toasts), full (dots, badges).
- Shadow: none in the page flow; `shadow-float` (toast, menu),
  `shadow-dialog`.
- Motion: 150 ms (`--duration-quick`) and 200 ms (`--duration-calm`), eased.
  Everything stops when "reduce motion" is on.
- Icons: lucide-react only, always `aria-hidden="true"` when decorative.

## Components (src/components/ui)

Button (primary, secondary, quiet, danger; md/sm, both 44 px tall; loading),
ButtonLink, TextLink, Field + Input + Select + FieldError, Checkbox, Panel
(plain/taken/error), Badge, ErrorAlert, Dialog (native `<dialog>`), Toast,
EmptyState, Skeleton + SkeletonList, PageHeader. Tests: ui.test.tsx.

Rules: red only for real errors. Status is never colour alone. Every
interactive element has a visible focus ring (3 px accent outline).

## Logo

`LogoMark` (src/components/Logo.tsx) = public/favicon.svg: a tiny timeline,
a filled dot (taken) and an open dot (to take), each with its dose line.

## Progress

- [x] Phase 0: look and listen
- [x] Phase 1: direction chosen (Daylight sections, one font family)
- [x] Phase 2: tokens, components, pages moved onto them
- [x] Phase 3: app shell. Skip link, header with logo + nav (Today, My
      medicines, About; aria-current), phone menu (below 768 px; Escape and
      page change close it), footer (disclaimer + About link), per-page
      <title> (React 19), favicon.svg, apple-touch-icon, meta description,
      Open Graph image (public/og-image.png), styled 404 (NotFoundPage).
      Header says "MedTrack".
- [x] Phase 4: home page. Headline h1, short plain intro, one call to
      action (Get started) + About link, DayPreview illustration (made-up
      demo medicines) whose finished morning folds into one line ~1 s after
      load (the site's one orchestrated motion; already folded when reduce
      motion is on). "Does / never does" section. Removed claims about the
      overdue note and weekly view (not built). h1s renamed with OK:
      home = headline, About = "About MedTrack".
- [x] Phase 5: app pages one by one
  - [x] Today: timeline spine, parts of the day (Morning <12, Afternoon
        12-16:59, Evening 17-20:59, Night 21+; empty parts hidden), "Now
        HH:MM" line updated every minute, date line. A part already done when
        the page opened starts folded ("Morning: all 2 taken" + Show/Hide
        doses, aria-expanded); parts finished during the visit stay open so
        Undo keeps focus. Headings/now line are role=presentation <li>s so
        the list still counts only doses. "To take" hidden below 640 px.
  - [x] My medicines: count line, one Add button, rows with Edit
        (secondary) + Delete (quiet) on the right (stacked on phones),
        inline red confirm panel kept, "deleted" message as a Toast (focus
        still goes to the h1), Try again on load error, skeleton rows.
        Removed "Back to today's checklist" (the nav does it).
  - [x] Add/edit form: Field components, "Times" legend + hint (dropped
        "(24-hour)": the browser shows its own time format), part-of-day note
        next to each time ("Evening"), focus moves to a new time and back
        after Remove, loading skeleton.
- [x] Phase 6: polish and proof
      - og:image/og:url are full addresses at build time (VITE_SITE_URL from
        APP_URL in CI; vite.config.ts absoluteOpenGraph)
      - About page on PageHeader; "Now" capitalised in the home preview
      - Labels: "Manage medicines" -> "Edit my medicines"; form "Loading…"
        -> "Loading this medicine…"
      - Checked in Chrome at 320, 375, 640 (= 200% zoom), 768, 1280 px;
        light + dark; reduce motion (home preview starts folded)

## Waiting for approval (tested text)

| Where | Now | Proposed | Why |
|---|---|---|---|
| Home button | Get started | Open today's checklist | Says what happens; same words as the 404 page |
| Home link | About this app | About this project | Same words as the footer link |
| About page link | Back to home | Go to the home page | Same words as the 404 page |

## Lighthouse (after merging, on the dev address)

Chrome > open the dev site > right-click > Inspect > Lighthouse tab >
Mode: Navigation, Device: Mobile, tick Performance, Accessibility, Best
practices > Analyze page load. Repeat for /app and /app/medicines.
Targets: Accessibility 95+, Best practices 95+, Performance 90+.
