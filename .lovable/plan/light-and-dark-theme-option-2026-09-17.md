# Light and dark theme option

## What will change
- Add an Appearance section to Settings with Light, Dark, and System options.
- Apply the selected theme across every page, including the sidebar, cards, tables, dialogs, and charts.
- Remember the selection on the current device and follow operating-system changes when System is selected.
- Prevent an incorrect light-theme flash while a saved dark preference loads.

## Technical details
- Add a small client-side theme provider using the existing semantic light/dark color tokens.
- Store only the display preference in browser storage; no account or business data changes are needed.
- Mount the provider at the app root and use the existing button design for the selector.
- Verify switching and persistence in the live preview at desktop and mobile widths.
