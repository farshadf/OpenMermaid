# Accessibility quality bar

Open Mermaid targets WCAG 2.2 Level AA for the application shell and authored public pages. This target does not make arbitrary user-provided Mermaid source or generated diagrams automatically conformant.

## Product responsibilities

- semantic landmarks, headings, labels, descriptions, status messages, and errors;
- complete keyboard operation without traps;
- visible focus, logical focus order, and focus restoration after dialogs/actions;
- touch targets and layouts usable at 320 CSS pixels and 400% zoom;
- light, dark, forced-color, system theme, and reduced-motion support;
- source/preview tabs that expose state and relationships to assistive technology;
- non-color cues for validity, conflicts, destructive actions, and maturity labels;
- preserved Mermaid source and guidance for `accTitle` and `accDescr`;
- static examples with `<title>`, `<desc>`, and visible equivalent descriptions;
- errors that identify the source location without removing the last valid preview;
- no timed interaction required for authoring or recovery.

## Author responsibilities

Authors must decide whether the diagram accurately communicates its purpose and whether the final publishing surface is accessible. They should:

- write a specific title and concise purpose/conclusion description;
- keep the source or an equivalent ordered list/table available;
- avoid relying on color, shape, or position alone;
- control density and reading order;
- check contrast against the actual export background;
- test the final embedded SVG, raster image, document, or presentation—not only the editor.

Open Mermaid must never show a blanket “accessible” badge for a valid diagram.

## Automated gates

- axe checks on public routes and core editor states with zero serious or critical findings;
- semantic HTML, label, name/role/value, contrast, and landmark assertions;
- responsive screenshots/measurements at 320px and representative desktop sizes;
- keyboard workflows for document management, editor commands, preview tabs, export, sharing, and dialogs;
- reduced-motion and forced-colors emulation where supported;
- Accessibility score 100 in Lighthouse for static routes, the editor shell, and performance
  diagnostics.

Automation does not replace manual review.

## Manual release matrix

1. Keyboard-only operation in each supported browser engine.
   In both source editors, press Tab within a line to insert two spaces. Select several lines and use Tab and Shift+Tab to indent and outdent. Undo the edit. Press Escape then Tab to move forward out of the source, or Escape then Shift+Tab to move back. Verify the shortcut hint is visible and announced on focus.
2. Screen-reader smoke test of navigation, document library, CodeMirror label/instructions, diagnostics, source/preview mode, export controls, share warning, storage error, conflict dialog, and delete undo.
3. Browser zoom to 400% and text-spacing override without lost content or two-dimensional page scrolling except the diagram/editor regions that require it.
4. 320px CSS viewport and current iOS Safari touch operation.
5. Forced-colors mode and both high/low ambient theme choices.
6. Reduced-motion preference with no essential information conveyed only through animation.
7. Large source, long title, Unicode, right-to-left text inside source, and long translated-string simulation.
8. Exported SVG and PNG reviewed with their final background and text alternative.

Record browser/assistive-technology versions and unresolved limitations in the release evidence.

### Templates Studio walkthrough

Use the [trial build](V3_PILOT.md) with synthetic data. This is a reviewer checklist, not a script to give to first-time participants. Record the revision, browser, device, assistive technology, observed result and first failing step for each pass.

1. At 400% browser zoom on a 1280 px window, tab through the six navigation links. Check that the focused link remains visible. Search for `rollback plan`, open the procedure and return. Confirm the result and thumbnail still describe the same diagram.
2. With a screen reader, clear the search and open **Help me choose**. Answer, go back, skip and show matches. Check that the question, selected answer, result count and alternatives are understandable without seeing the images. Exit and check focus and the previous catalogue state.
3. Use the sign-in examples to compare a sequence and a decision. Read the question, trade-off and source without a pointer. In the session example, set the length to 0, correct it to 15 and turn off renewal. Confirm that the invalid value is explained, the corrected preview has no renewal path and switching tabs does not lose the edit.
4. On iOS Safari, repeat the form at narrow width with VoiceOver. Reach preview, zoom, Fit, download and cancel without a gesture that requires two fingers. Check that the software keyboard does not trap focus or hide the current field. Turn VoiceOver off and verify pinch and drag separately.
5. In forced colors and reduced motion, review the threshold example at 749 and 750 with a 750 cutoff. Verify the decision and the selected tab without relying on color. Cancel the modified form and check that the prior document remains unchanged.

Keep actual hardware, browser emulation and automated axe results separate. A missing device or assistive technology is an untested case.
