# Crochet calculator — MVP design system

Status: approved visual direction for Epic 1 (rectangular striped blanket). This document is the source of truth for shared visual values; the [MVP mockups](mvp-mockups.html) show how they apply to each page. The reviewed interface states and responsive behaviour are recorded below and in #13.

## Visual direction

A warm, editorial, craft-oriented interface inspired by Cat's [Yet Another AI Blog](https://yetanotheraiblog.substack.com/). Use cream, dark ink, teal and restrained dusty pink. Keep the interface simple and focused on the blanket rather than dashboard decoration.

## Colour tokens

| Token | Value | Purpose |
| --- | --- | --- |
| `--color-background` | `#FFF8EE` | Main page background |
| `--color-surface` | `#FFFCF7` | Lighter cream for cards, boxed controls and inputs |
| `--color-border` | `#DFD2C8` | Subtle outlines and separators |
| `--color-text` | `#231C1F` | Primary text and headings |
| `--color-primary` | `#176B70` | Primary action, links and active accents |
| `--color-accent` | `#EDC5CC` | Restrained dusty pink accent and secondary treatments |

Only boxed elements should use the lighter cream: e.g. the striped rectangle style card, yarn name and weight fields, and other active form inputs. Keep the surrounding page cream. Avoid introducing extra lighter panels solely for decoration. Disabled styles must remain distinguishable from active styles.

User-selected yarn colours belong to the blanket design data, not this interface palette.

## Typography

| Token | Value | Use |
| --- | --- | --- |
| `--font-heading` | Caprasimo, serif | Page and major section headings |
| `--font-editorial` | Lora, serif | Editorial and explanatory text |
| `--font-body` | system-ui, sans-serif | Form labels, inputs, buttons, quantities and other functional text |

Maintain a clear hierarchy and legible text, including on small screens.

## Spacing and corners

Starter values for consistent spacing and corners (refine during responsive review):

| Token | Value |
| --- | --- |
| `--space-sm` | `8px` |
| `--space-md` | `16px` |
| `--space-lg` | `24px` |
| `--radius-sm` | `4px` |
| `--radius-md` | `8px` |

## Component guidance

- **Style cards:** lighter cream surface with a subtle border, thumbnail, style name, description and clear action. Unavailable styles have a visually distinct disabled treatment and explanatory label.
- **Inputs:** consistent lighter cream fill and border; visible labels and units, including grams and centimetres.
- **Actions:** teal for the primary action, secondary actions visually subordinate. Reserve dusty pink for accent/secondary treatments.
- **Colour picker:** retain the compact yarn colour field in the page layout. Clicking it opens a picker with a visual colour control, editable HEX and RGB values and colour name. Changes to the colour values update the swatch; the chosen colour is stored with the design and reflected in the blanket preview. Do not assume a free-text colour name is a valid colour value.
- **Blanket preview:** render the actual selected yarn colours and generated stripe proportions; keep UI chrome separate. Designer controls are blanket body width, Number of stripes, Consistent/Random stripe widths, and optional border. Generate the preview from these settings instead of exposing an editable stripe list. Detailed stripe instructions belong on the pattern/export page. No row counter in MVP.

## Starter CSS custom properties

```css
:root {
  --color-background: #FFF8EE;
  --color-surface: #FFFCF7;
  --color-border: #DFD2C8;
  --color-text: #231C1F;
  --color-primary: #176B70;
  --color-accent: #EDC5CC;
  --font-heading: "Caprasimo", serif;
  --font-editorial: "Lora", serif;
  --font-body: system-ui, sans-serif;
  --space-sm: 8px;
  --space-md: 16px;
  --space-lg: 24px;
  --radius-sm: 4px;
  --radius-md: 8px;
}
```

These are design references rather than application code. Reuse the shared tokens when implementing each screen instead of hard-coding repeated values.

## Accessibility and reviewed interface states

Ensure readable contrast, visible keyboard focus, labelled controls and keyboard-operable interactions. Do not communicate errors, availability or selection through colour alone. Check contrast for actual colour pairings, including accent text and disabled controls.

- Required measurements begin blank; default safety margin is 10%. Show inline validation on blur or attempted progression. Preserve entered values and block generation until required values are valid.
- Use an actionable warning when either yarn exceeds its usable budget, showing each affected colour's shortage in grams. Keep edited designs and allow local autosave, but block copying or downloading instructions until feasible.
- First visit has no resume section. A returning visitor with a valid saved project can resume it. One active project is stored locally; ask before replacement.
- Mobile and desktop are equally supported at launch. Stack the preview and yarn summary above the pattern controls on narrow screens, avoid horizontal overflow, provide touch-friendly actions and a full-width picker.
- Reviewed mockups include selectors for empty/invalid/infeasible input, saved/unsaved/replacement home state, and valid/over-budget designer and export states.

The mockup uses an illustrative error colour (`#9D3131`) and teal keyboard focus. Verify contrast, final state styling, actual browser behaviour and responsive layouts during implementation; exact error/warning and disabled tokens remain refinable. The mockup is a design reference, not working persistence, calculation or export code.
