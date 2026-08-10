# Ireme SchoolHub UI/UX Design System & Principles

## Executive Summary
This document outlines the visual identity, interaction design, typographic hierarchy, and UI architecture for the **Ireme SchoolHub** platform (`ndangira.rw`). The design system prioritizes professional clarity, readability, institutional authority, and responsive performance across all device viewports.

---

## 1. Core Visual Philosophy: "Anti-Slop" Craftsmanship

Ireme SchoolHub enforces strict quality rules to eliminate generic, low-effort AI visual patterns:

- **No Arbitrary Visual Noise**: No glowing neon borders, purple-to-cyan gradients, unrequested glassmorphism, or heavy drop shadows.
- **Purposeful Palette**: Interfaces default to clean, high-contrast light backgrounds with warm/cool neutral balances. Dark surfaces are strictly reserved for specialized proctoring dashboards and terminal logs.
- **Flat Elevation Hierarchy**: Hierarchy is established using negative space, typography weights, and delicate hairline borders (`border-slate-200`) rather than deep drop shadows.
- **Mathematical Radius Rule**: Outer container radii (`rounded-xl` / 12px) strictly match inner child radii (`Inner Radius = Outer Radius - Padding`).
- **Restrained Emojis & Badges**: Emojis and visual badges are used sparingly and only when they convey direct functional status (e.g., status badges, security alerts).

---

## 2. Color Palette & Functional Tokens

### Light Mode Foundations (Primary Interface)
- **Canvas Background**: `bg-slate-50` / `#F8FAFC` — Subtle, cool light gray minimizing eye strain.
- **Surface Cards**: `bg-white` — Pure white elevated surfaces with `border border-slate-200/80`.
- **Primary Text**: `text-slate-900` — High contrast deep slate for crisp legibility.
- **Muted Text**: `text-slate-600` / `text-slate-500` — Secondary meta information meeting WCAG AA contrast (minimum 4.5:1 ratio).

### Institutional Brand Accents
- **Primary Action (Rwanda Blue)**: `bg-blue-600` (`hover:bg-blue-700`) — Authoritative blue for primary CTA buttons and active navigation tabs.
- **Secondary Accent (Emerald)**: `bg-emerald-600` — Verification badges, approved application stages, and active status indicators.
- **Warning / Security (Amber & Rose)**: `bg-amber-500`, `bg-rose-600` — Pending reviews, proctoring violation alerts, and destructive action triggers.

### Specialized Proctoring Mode (Dark Canvas)
- **Proctoring Stage**: `bg-slate-950` — Pure dark canvas isolating camera feeds, live audio monitoring, and timed test question views.

---

## 3. Typographic Hierarchy & Scale

Ireme SchoolHub pairs modern sans-serif fonts for UI controls with refined serif display typography for institutional headers:

- **Body & Controls**: *Plus Jakarta Sans* / *Inter*
- **Institutional Titles & Certificates**: *Playfair Display* / *Georgia*

### Font Size Scale (Step Ratio 1.25)
| Level | Font Size | Line Height | Weight | Application |
| :--- | :--- | :--- | :--- | :--- |
| **Display Header** | `text-4xl` (36px) | `leading-tight` (1.2) | `font-bold` | Public landing hero headline |
| **Panel Heading (H1)** | `text-2xl` (24px) | `leading-snug` (1.3) | `font-semibold` | Dashboard view titles |
| **Section Heading (H2)** | `text-lg` (18px) | `leading-normal` (1.4) | `font-medium` | Card & modal section titles |
| **Body Text** | `text-sm` (14px) / `text-base` (16px) | `leading-relaxed` (1.6) | `font-normal` | Paragraphs, job descriptions, instructions |
| **Controls & Labels** | `text-xs` (12px) | `leading-none` (1.0) | `font-medium` | Buttons, badges, tabular data headers |

---

## 4. Spacing, Layout & Touch Targets

1. **Rhythmic Padding**: Container outer padding (`p-6` or `p-8`) always equals or exceeds inner element spacing (`space-y-4`).
2. **Control Proportions**: Button horizontal padding is strictly twice the vertical padding (`px-4 py-2` or `px-6 py-3`).
3. **Single-Line Button Labels**: Text inside buttons, tabs, and status pills never wraps or truncates onto multiple lines.
4. **Touch Target Standard**: Touch targets on mobile interfaces maintain a minimum size of `44px x 44px`.
5. **Responsive Range**:
   - Mobile (`sm:` < 640px): Single-column stacked layouts with drawer menus.
   - Tablet (`md:` 768px): Two-column split views for candidate review.
   - Desktop (`lg:` 1024px+): Multi-pane dashboard layouts with sticky filters and sidebars.

---

## 5. Micro-Interactions & Animation Guidelines

- **Transitions**: Native CSS transitions (`transition-all duration-200 ease-in-out`).
- **Hover Feedback**: Subtle background shifts (`hover:bg-slate-100`) and slight shadow elevations (`hover:shadow-md`).
- **Route & Tab Transitions**: Clean fade-in animations via `motion` (`initial={{ opacity: 0, y: 6 }}` to `animate={{ opacity: 1, y: 0 }}`).
- **Subtle Pulse & Spinners**: Loading states feature discrete spinners (`animate-spin`) without blocking whole-screen interactivity when non-critical operations take place.
