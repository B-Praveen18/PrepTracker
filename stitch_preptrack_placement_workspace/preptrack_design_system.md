---
name: "PrepTrack Design System"
description: "A precision-focused, dark-first productivity design system for PrepTrack, inspired by Linear and Notion with subtle indigo-violet accents and crisp neutral surfaces."
---

## Overview

PrepTrack is a personal placement preparation workspace built for students preparing for campus placements. The interface is calm, structured, and high-signal—designed to feel like a modern engineering productivity tool rather than a gamified study app.

- **Brand Personality:** Focused, disciplined, and uncluttered.
- **Design Style:** Precision Minimalism with tonal surface layering and subtle low-contrast borders. Dark mode is the default workspace polarity, with an optional light mode for bright environments.
- **Explicit Constraints:** Avoid excessive gradients, neon colors, heavy drop shadows, and repetitive card chrome. Use color purposefully to indicate active navigation, primary actions, and task completion states.

## Colors

The palette is anchored by a deep neutral slate-charcoal surface hierarchy (`#121319` to `#292930` in dark mode, `#FBF8FF` to `#E4E1EB` in light mode) paired with a subtle indigo-violet primary accent (`#BDC2FF` on dark, `#4450B7` on light) and `#5E6AD2` primary container.

- **Primary:** Used for primary CTAs, active navigation indicators, progress fills, and interactive focus rings.
- **Surface Hierarchy:** Uses tonal steps (`surface-container-lowest`, `surface-container-low`, `surface-container`, `surface-container-high`) to separate the persistent sidebar, main workspace, and elevated cards without heavy shadows.
- **Semantic Status:** `success` marks completed tasks and active study streaks; `tertiary` marks upcoming revision reminders; `error` marks overdue or missed items.

```yaml
colors:
  light:
    primary: "#4450B7"
    on-primary: "#FFFFFF"
    primary-container: "#5E6AD2"
    on-primary-container: "#FDFAFF"
    secondary: "#575B84"
    on-secondary: "#FFFFFF"
    secondary-container: "#CBCEFE"
    on-secondary-container: "#52577F"
    tertiary: "#834F00"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#A56500"
    on-tertiary-container: "#FFFAF8"
    success: "#1B6E42"
    on-success: "#FFFFFF"
    success-container: "#D3F4DF"
    on-success-container: "#0B4627"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#FBF8FF"
    on-background: "#1B1B22"
    surface: "#FBF8FF"
    surface-dim: "#DBD9E2"
    surface-bright: "#FBF8FF"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F5F2FC"
    surface-container: "#EFECF6"
    surface-container-high: "#E9E7F0"
    surface-container-highest: "#E4E1EB"
    on-surface: "#1B1B22"
    surface-variant: "#E2E1F1"
    on-surface-variant: "#454652"
    outline: "#767684"
    outline-variant: "#C6C5D5"
    inverse-surface: "#303037"
    inverse-on-surface: "#F2EFF9"
    inverse-primary: "#BDC2FF"
    shadow: "#000000"
    scrim: "#000000"
  dark:
    primary: "#BDC2FF"
    on-primary: "#121F8B"
    primary-container: "#5E6AD2"
    on-primary-container: "#FDFAFF"
    secondary: "#C0C3F2"
    on-secondary: "#292D53"
    secondary-container: "#42466E"
    on-secondary-container: "#B1B5E3"
    tertiary: "#FFB867"
    on-tertiary: "#482900"
    tertiary-container: "#A56500"
    on-tertiary-container: "#FFFAF8"
    success: "#74DAA0"
    on-success: "#00391D"
    success-container: "#165232"
    on-success-container: "#9CF0BE"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#121319"
    on-background: "#E4E1EB"
    surface: "#121319"
    surface-dim: "#121319"
    surface-bright: "#393840"
    surface-container-lowest: "#0D0E14"
    surface-container-low: "#1B1B22"
    surface-container: "#1F1F26"
    surface-container-high: "#292930"
    surface-container-highest: "#34343B"
    on-surface: "#E4E1EB"
    surface-variant: "#454652"
    on-surface-variant: "#C6C5D5"
    outline: "#908F9E"
    outline-variant: "#454652"
    inverse-surface: "#E4E1EB"
    inverse-on-surface: "#303037"
    inverse-primary: "#4854BB"
    shadow: "#000000"
    scrim: "#000000"
```

## Typography

A three-role technical type system: **Red Hat Display** for page titles and metric figures, **Instrument Sans** for all interface labels, task descriptions, and body copy, and **Source Code Pro** for tabular durations, streak counters, and technical tags. Numeric metrics and timestamps always use `tabular-nums`.

```yaml
typography:
  display-lg:
    fontFamily: "Red Hat Display"
    fontSize: 36px
    fontWeight: 600
    lineHeight: 44px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Red Hat Display"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 36px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Red Hat Display"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 36px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Red Hat Display"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.15px
  title-lg:
    fontFamily: "Instrument Sans"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  title-md:
    fontFamily: "Instrument Sans"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Instrument Sans"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
  label-md:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Instrument Sans"
    fontSize: 11px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 0.2px
  mono-md:
    fontFamily: "Source Code Pro"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "Source Code Pro"
    fontSize: 11px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

PrepTrack uses a desktop-first **App Shell** with a fixed-width persistent left sidebar (`240px`) and a fluid main workspace (`max-w-7xl` inner container) built on a strict `4px` / `8px` spacing grid. On smaller viewports (`< 1024px`), the sidebar collapses behind a drawer toggle and multi-column dashboard grids stack into a single column.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 28px
  page-margin: 32px
```

## Elevation & Depth

Hierarchy relies on **tonal surface layering** and **1px low-contrast ghost borders** (`outline-variant` at subtle opacity) rather than drop shadows. The persistent sidebar sits on `surface-container-lowest`, the main canvas on `surface`, and dashboard panels on `surface-container-low` with crisp `1px` borders. Interactive hover states step up one tonal level to `surface-container-high`.

## Shapes

Corners are crisp and restrained, matching modern engineering tools: `6px` default radius for buttons, inputs, and task rows; `8px` for cards and charts; `4px` for subject tags and checkboxes.

```yaml
rounded:
  sm: 4px
  DEFAULT: 6px
  md: 8px
  lg: 12px
  xl: 16px
  full: 9999px
```

## Motion & Micro-interaction

Motion is crisp and immediate. Task checkboxes, theme switches, and sidebar hover states respond within `100ms` using `ease-out`. Progress bars and chart transitions ease smoothly over `200ms`. Nothing loops or animates purely for decoration, and `prefers-reduced-motion` is respected.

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

- **Tone:** Direct, calm, and encouraging without hype. Avoid exclamation marks or gamified fluff.
- **Capitalisation:** Sentence case for section headings, task descriptions, and button labels; Title Case for navigation items and subject names (`DSA`, `OOP`, `DBMS`, `SQL`, `OS`, `Computer Networks`, `Aptitude`).
- **Numbers & Units:** Always use `tabular-nums`. Display durations as `45m`, `1h 30m`, or `6.5 hrs`; dates as `Friday, Dec 4, 2026`; percentages as `50%`.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Checkbox** → `@components/checkbox.html` — `checkbox-standard`, `checkbox-group`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
