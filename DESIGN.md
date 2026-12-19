---
name: Layer
description: Hebrew storefront and order tools for a local 3D printing demo.
colors:
  wolt: "#009bda"
  blue: "#007cae"
  action: "#0078a7"
  action-hover: "#006f9c"
  soft: "#e9f7fd"
  soft-ink: "#006d9a"
  soft-hover: "#d7f0fa"
  info-ink: "#215a73"
  focus: "#0076ad"
  sky: "#e7f7ff"
  lavender: "#f2ecff"
  cream: "#fff3dc"
  warning: "#fff3e4"
  warning-ink: "#85400f"
  danger: "#ac2d3b"
  canvas: "#fff"
  ink: "#202125"
  muted: "#565d65"
  gray: "#f3f5f6"
  line: "#e5e8eb"
  field-line: "#cbd1d5"
  search: "#f2f3f5"
  placeholder: "#666e75"
typography:
  display:
    fontFamily: "Heebo Variable, Arial, sans-serif"
    fontSize: "3.7rem"
    fontWeight: 900
    letterSpacing: "-.04em"
    lineHeight: 1.2
  headline:
    fontFamily: "Heebo Variable, Arial, sans-serif"
    fontSize: "2.5rem"
    fontWeight: 850
    letterSpacing: "-.028em"
    lineHeight: 1.2
  section:
    fontFamily: "Heebo Variable, Arial, sans-serif"
    fontSize: "1.87rem"
    fontWeight: 850
    letterSpacing: "-.028em"
    lineHeight: 1.2
  dialog:
    fontFamily: "Heebo Variable, Arial, sans-serif"
    fontSize: "1.55rem"
    fontWeight: 850
    letterSpacing: "-.028em"
    lineHeight: 1.2
  title:
    fontFamily: "Heebo Variable, Arial, sans-serif"
    fontSize: "1.26rem"
    fontWeight: 850
    letterSpacing: "-.028em"
    lineHeight: 1.2
  body:
    fontFamily: "Heebo Variable, Arial, sans-serif"
    fontSize: "1rem"
    fontWeight: 450
    lineHeight: 1.45
  caption:
    fontFamily: "Heebo Variable, Arial, sans-serif"
    fontSize: ".89rem"
    fontWeight: 450
    lineHeight: 1.45
  label:
    fontFamily: "Heebo Variable, Arial, sans-serif"
    fontSize: "1rem"
    fontWeight: 700
    lineHeight: 1.45
  input:
    fontFamily: "Heebo Variable, Arial, sans-serif"
    fontSize: "1rem"
    fontWeight: 480
    lineHeight: 1.45
  button:
    fontFamily: "Heebo Variable, Arial, sans-serif"
    fontSize: "1rem"
    fontWeight: 750
    lineHeight: 1.45
  primary:
    fontFamily: "Heebo Variable, Arial, sans-serif"
    fontSize: "1.07rem"
    fontWeight: 750
    lineHeight: 1.45
rounded:
  field: "12px"
  control: "14px"
  viewer: "17px"
  panel: "18px"
  image: "19px"
  route: "20px"
  chip: "22px"
  sheet: "23px"
  dialog: "25px"
  banner: "26px"
  pill: "40px"
  search: "45px"
  circle: "50%"
spacing:
  icon: "8px"
  tight: "9px"
  pair: "14px"
  row: "16px"
  inset: "17px"
  stack: "19px"
  grid: "20px"
  dialog: "25px"
  section: "34px"
components:
  button-primary:
    backgroundColor: "{colors.action}"
    textColor: "{colors.canvas}"
    typography: "{typography.primary}"
    rounded: "{rounded.control}"
    padding: "10px 19px"
    width: "100%"
  button-primary-hover:
    backgroundColor: "{colors.action-hover}"
  button-secondary:
    backgroundColor: "{colors.soft}"
    textColor: "{colors.soft-ink}"
    typography: "{typography.button}"
    rounded: "{rounded.control}"
    padding: "10px 19px"
  button-secondary-hover:
    backgroundColor: "{colors.soft-hover}"
  button-inverse:
    backgroundColor: "{colors.canvas}"
    rounded: "{rounded.pill}"
    padding: "12px 21px"
  button-inverse-hover:
    backgroundColor: "{colors.sky}"
  button-link:
    textColor: "{colors.blue}"
  button-round:
    backgroundColor: "{colors.gray}"
    textColor: "{colors.ink}"
    rounded: "{rounded.circle}"
    size: "40px"
  input:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.input}"
    rounded: "{rounded.field}"
    padding: "11px 14px"
    width: "100%"
  search:
    backgroundColor: "{colors.search}"
    rounded: "{rounded.search}"
    padding: "0 18px"
    height: "46px"
  tab:
    textColor: "{colors.ink}"
    padding: "10px 0"
  tab-active:
    textColor: "{colors.blue}"
  chip:
    backgroundColor: "{colors.gray}"
    textColor: "{colors.ink}"
    rounded: "{rounded.chip}"
    padding: "8px 13px"
  chip-hover:
    backgroundColor: "{colors.soft}"
  match:
    backgroundColor: "{colors.soft}"
    textColor: "{colors.soft-ink}"
    rounded: "{rounded.control}"
    padding: "{spacing.inset}"
  warning:
    backgroundColor: "{colors.warning}"
    textColor: "{colors.warning-ink}"
    rounded: "{rounded.control}"
    padding: "{spacing.inset}"
  swatch:
    size: "32px"
    rounded: "{rounded.circle}"
  product-image:
    rounded: "{rounded.image}"
    width: "100%"
  viewer:
    height: "280px"
    rounded: "{rounded.viewer}"
---

# Design System: Layer

## Overview

**Creative North Star: "The Local Print Shop"**

A customer should be able to recognize the same object on the shelf, in the model viewer and on an order. The object carries the color. A white canvas, heavy Hebrew titles and blue controls keep the next step clear.

The shop shows how a print catches the light. The workbench shows what it takes to make it. Keep the model, its dimensions and the estimate close together so a change of material or scale is easy to check.

**Key Characteristics:**

- Right-to-left reading order with explicit direction for measurements and prices.
- Bright, textured prints on softly lit backgrounds.
- Blue actions, dark headings and muted explanations.
- Compact order rows with visible status and a separate total.

## Colors

### Primary

Use Wolt cyan for small markers such as the latest event, active tab underline and empty-state icon. Blue carries links and order status. The deeper action blue supports white button text and darkens on hover. Soft blue pairs with dark blue labels for secondary controls and with deeper info ink for supporting copy.

**The Selection Rule.** Give a selected filament a check mark, a ring and a readable color name. A hue alone cannot tell the customer which material will arrive.

### Secondary

Sky, lavender and cream distinguish illustrated choices. A pale orange warning with brown text explains a constraint. Red text calls attention to actions such as reporting a problem.

### Neutral

Ink carries titles and values on white. Muted gray describes them. Use light gray for utility controls, a fine line between rows and the stronger field stroke around editable values.

## Typography

Heebo Variable carries both Hebrew and Latin text, with Arial and a generic sans-serif fallback. Use the compact display face over imagery. The remaining headings share a weight and tight tracking, with size distinguishing page, section, dialog and product titles. Body copy has more line spacing. Captions carry context such as print time and location.

**The Measurement Rule.** Keep dimensions and their unit together in a left-to-right run. Use tabular figures in the quote, isolate filenames and let long names wrap.

## Layout

Center the shop within a broad column (91%, capped at 1200px). Use the narrower desk (950px maximum) for order history and detail. Place labels at the right and trailing amounts or navigation cues at the left. Leave a regular gap between rows (16px) and more room between sections (34px).

- At 1150px and below, tighten the shop grid and shelf gaps to 14px. Four products still fit.
- At 950px and below, let a partial product show at the shelf edge, collapse account labels and wrap desk tools.
- At 720px and below, keep 16px page margins. Search occupies a full row. Stack the illustrated choices, model configuration and order detail. Each shelf item takes 46% of the row and snaps to the reading edge.
- At 540px and below, narrow the banner copy and anchor the artwork at bottom left. At 390px and below, reduce the mark, artwork and swatches to retain space for the labels.

## Elevation & Depth

Product lighting and contact shadows describe the printed form. The viewer uses a white center fading to cool gray. Shop rows and product captions rest directly on the canvas.

**The Overlay Rule.** Use a small shadow for the favorite control over imagery and a wider shadow with a dim backdrop for a modal. Keep the surrounding list flat.

## Shapes

Use the smallest corners for editable fields, slightly rounder ones for actions and notices, and broader curves to clip artwork. Reserve circles for single icons and filament samples. The search field has fully rounded ends. Underlined tabs have square edges.

## Components

### Actions

Use a full-width primary action in a dialog footer (minimum height 52px). When the price is known, put the verb and shipping-inclusive amount at opposite ends. Secondary buttons start at 46px high. Use a white pill over saturated artwork and a text link for an alternate route. Buttons compress slightly on press and dim when disabled.

### Search and fields

A magnifier sits on the right inside the gray search field. Show a clear control once there is a query. Focus outlines the whole search field. Other inputs have visible labels above them and an offset blue keyboard outline (3px stroke, 3px offset). File targets have a dashed border and brighten on hover or drag.

### Product shelf and choices

Clip the image separately from the title and starting price. Give the favorite control its own target at the image’s upper left. On hover, enlarge the print inside its crop. Illustrated choices use a short title, one supporting line and a left arrow. Prompt chips wrap and turn light blue on hover.

### Model and quote

Show the selected color above the swatches. Pair the model with its measurements and the editable print options. Keep printer availability in a blue panel with the time estimate below. Use an orange warning when the chosen settings cannot be fulfilled. Separate the grand total from the itemized amounts with a fine rule.

### Orders and dialogs

The workbench shows the selected tab with a cyan underline. Each job row pairs a colored model icon with a title, identifying details and a written status. Timeline events run down the right edge, newest first.

The standard and wide dialogs have distinct width caps (540px and 880px). Scroll the content between the header and action area. On phones, dock the sheet at the bottom, round only its top corners and allow for the safe area. The desktop dialog rises gently on entry. Suppress CSS animations and transitions when reduced motion is requested.

## Do's and Don'ts

- **Do** keep the chosen color, dimensions and price visible when reviewing a print.
- **Do** point forward arrows left and back arrows right in the Hebrew interface.
- **Do** keep the independent demo label legible alongside the Wolt mark.
- **Don't** rely on color alone to communicate selection or order status.
- **Don't** bury the final price inside the scrollable body of the configuration sheet.
- **Don't** add shadows around every product or order row.
