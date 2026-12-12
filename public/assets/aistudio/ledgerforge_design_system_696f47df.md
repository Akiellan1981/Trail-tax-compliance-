---
name: "LedgerForge Statutory System"
description: "A crisp, high-precision light-mode design system for Indian tax and compliance simulation workflows."
---

## Overview

LedgerForge is a practical apprenticeship sandbox for students and trainees learning Indian statutory compliance across GST, Income Tax, TDS, PF, and ESI. The interface combines the procedural clarity of official government filing portals with the immediate diagnostic feedback of a modern training workbench.

The visual personality is **Crisp Statutory**: structured, authoritative, and calm under high data density. Clean slate-tinted surfaces, sharp 4px containers, 1px hairline borders, and zero drop shadows keep attention on invoices, tax computations, and automated error flags.

## Colors

The palette pairs a deep **Garnet Crimson** primary (`#780026` / `#9F1239`) for authoritative statutory actions and active portal states with a **Verdigris Teal** secondary (`#006A61`) for verified reconciliations, tax savings, and passing evaluation checks. Neutral surfaces sit on a cool slate-white canvas (`#F8F9FF` and `#FFFFFF`) to support long study and filing sessions without glare.

- **Primary (`#780026`):** Primary calls to action, active navigation indicators, and statutory submission triggers.
- **Secondary (`#006A61`):** Verified ITC matches, regime savings highlights, and completed compliance milestones.
- **Warning (`#9A3412` / `#FFEDD5`):** Pending reconciliations, due-date alerts, and minor calculation discrepancies.
- **Error (`#BA1A1A` / `#FFDAD6`):** Automated evaluation flags, HSN/tax-slab mismatches, and invalid GSTIN/PAN entries.

```yaml
colors:
  primary: "#780026"
  on-primary: "#FFFFFF"
  primary-container: "#9F1239"
  on-primary-container: "#FFFFFF"
  secondary: "#006A61"
  on-secondary: "#FFFFFF"
  secondary-container: "#CCFBF1"
  on-secondary-container: "#004D46"
  tertiary: "#004231"
  on-tertiary: "#FFFFFF"
  tertiary-container: "#D1FAE5"
  on-tertiary-container: "#004231"
  warning: "#9A3412"
  on-warning: "#FFFFFF"
  warning-container: "#FFEDD5"
  on-warning-container: "#7C2D12"
  error: "#BA1A1A"
  on-error: "#FFFFFF"
  error-container: "#FFDAD6"
  on-error-container: "#93000A"
  background: "#F8F9FF"
  on-background: "#0B1C30"
  surface: "#F8F9FF"
  surface-dim: "#E2E8F0"
  surface-bright: "#FFFFFF"
  surface-container-lowest: "#FFFFFF"
  surface-container-low: "#F1F5F9"
  surface-container: "#E8EEF6"
  surface-container-high: "#DCE5F2"
  surface-container-highest: "#D1DDF0"
  on-surface: "#0B1C30"
  surface-variant: "#F1E6E8"
  on-surface-variant: "#475569"
  outline: "#64748B"
  outline-variant: "#CBD5E1"
  inverse-surface: "#1E293B"
  inverse-on-surface: "#F8FAFC"
  inverse-primary: "#FFB2BA"
```

## Typography

LedgerForge uses a three-role font system tailored for dense financial tables and statutory forms:

- **Outfit (`headline`):** Geometric clarity for page titles, module headers, and KPI figures.
- **Commissioner (`body`):** Humanist sans-serif with open counters for form labels, case-study briefs, and diagnostic explanations.
- **Source Code Pro (`mono`):** Fixed-width precision for GSTINs, PANs, HSN/SAC codes, challan numbers, and `tabular-nums` currency amounts.

```yaml
typography:
  display-lg:
    fontFamily: "Outfit"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 44px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Outfit"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Outfit"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 30px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Outfit"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: 0px
  title-lg:
    fontFamily: "Outfit"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  title-md:
    fontFamily: "Commissioner"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Commissioner"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  body-md:
    fontFamily: "Commissioner"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Commissioner"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0.1px
  label-lg:
    fontFamily: "Commissioner"
    fontSize: 13px
    fontWeight: 600
    lineHeight: 18px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Commissioner"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Commissioner"
    fontSize: 11px
    fontWeight: 600
    lineHeight: 14px
    letterSpacing: 0.3px
  mono-md:
    fontFamily: "Source Code Pro"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "Source Code Pro"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

The desktop application uses a **Persistent Left Rail (240px) + Contextual Top Bar (56px)** framing a **12-column Fluid Grid** inside the main workspace. Table-heavy filing views use **High-Precision Compact** density: 12px–16px vertical cell rhythm inside tables, paired with 24px outer page margins so dense schedules remain scannable. All spacing derives from a strict 4px base unit.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 32px
  page-margin: 24px
```

## Elevation & Depth

LedgerForge uses a **Sharp Statutory** flat-surface model with **zero drop shadows** on cards, tables, and form containers. Hierarchy is established exclusively through:

1. **Tonal surface stepping:** `surface` (`#F8F9FF`) canvas -> `surface-container-lowest` (`#FFFFFF`) primary work cards -> `surface-container-low` (`#F1F5F9`) table headers and sidebars.
2. **Crisp 1px hairline borders:** `border-outline-variant` (`#CBD5E1`) separates structural regions, table rows, and input fields without heavy visual weight.

## Shapes

Corners are deliberately restrained to reinforce a formal ledger and government-portal aesthetic: `4px` (`sm`) on cards, panels, and table wrappers; `2px` (`xs`) on form inputs, buttons, and checkboxes; and `9999px` (`full`) reserved strictly for compact status pills and avatar badges.

```yaml
rounded:
  xs: 2px
  sm: 4px
  DEFAULT: 4px
  md: 6px
  lg: 8px
  full: 9999px
```

## Motion & Micro-interaction

Motion is crisp, mechanical, and restrained. State transitions on buttons, table rows, and tabs resolve in 100ms. Diagnostic drawers and validation panels enter in 200ms with an ease-out deceleration curve. No decorative loops or ambient animations are permitted.

```yaml
motion:
  state-change:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone:** Direct, instructional, and procedurally exact—like a senior Chartered Accountant guiding an apprentice through a live return.
- **Capitalisation:** Sentence case for headings, buttons, and table headers; UPPERCASE `Roboto` / `Source Code Pro` only for statutory acronyms (`GSTIN`, `HSN`, `SAC`, `ITC`, `PAN`, `ITR-1`, `TDS`, `ECR`).
- **Action labels:** Verb + statutory object (`Validate GSTR-1`, `Reconcile ITC`, `Compare Tax Regimes`, `Run Error Check`). Never generic `Submit` or `OK`.
- **Numbers & currency:** Indian numbering format (`₹12,45,600.00`) with `tabular-nums` in all tables and computation summaries.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
