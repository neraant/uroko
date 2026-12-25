# Design system

Uroko's look: the fish and its scales, ultramarine with bright accents, Dela Gothic One for headings and Onest for text. Both fonts have Cyrillic and are served from our own domain.

## Playful and calm

Screens are playful by default. Wrap the call, the board, payments and error screens in `CalmTone` (`components/layout/calm-tone`): colors get quieter, headings switch to Onest, buttons go flat. Dialogs, menus and popovers opened inside it are calm too. As a direct child of `SidebarLayout` it fills the whole content area.

## Colors

- Text on a bright fill (`coral`, `sun`, `mint`, `sky`, `pink`) is always `text-ink`.
- Colored text uses the `-text` token on its `-soft` background, for example `bg-mint-soft text-mint-text`.
- `src/styles/contrast.test.ts` computes the contrast of every pair in all four themes. Add a new pair to `src/styles/contrast.ts`.

## Texts

Components take their built-in texts and the date format from `LabelsProvider` (`components/layout/labels-provider`). `{name}` and `{count}` in labels are replaced by the components.

## Values

`DatePicker` and `DateField` use `YYYY-MM-DD`, `TimePicker` and `TimeField` use 24-hour `HH:mm`, in every language. They give `null` while the field is empty or the time cannot be read.

`MoneyInput` and `MoneyField` use an integer in minor units with two fraction digits (D-31). They give `null` for an empty field and `NaN` for text that is not an amount, so `z.int()` rejects it. The typed text lives in the component, so hide the field with CSS instead of unmounting it while the form is open. `currency` only shows the code next to the amount.

`FileDropzone` passes on every dropped file, also those that do not match `accept`: check type and size in the caller.

## Empty screens

`EmptyState` with a scene from `components/illustrations/illustrations`. Scenes are decorative and hidden from screen readers, so the title has to say everything.

## Motion

Animations stop when the system asks for reduced motion, `globals.css` does it for everything. Do not wait for an animation before an action.
