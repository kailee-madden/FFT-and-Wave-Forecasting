# Reading waves

Run these commands in `web/` with Node 24 and npm.

- Install dependencies with `npm ci`.
- Start the development server with `npm run dev`.
- Build with `npm run build`, then run `npm run preview` and open the local URL printed by Vite.
- Run `npx playwright install chromium` once, then `npm test`. With Google Chrome installed you can skip the browser download and use `BROWSER_CHANNEL=chrome npm test`.

Serve the contents of `dist/` from any static directory. The guide needs JavaScript and uses only local assets. No Python, notebooks or data downloads are required.

## Add a figure

1. Give the lesson its own model and component. Test known samples in `tests/`. Keep only the selected input in state and derive the marker, text and accessible value from the same sample.
2. Use `Experiment` as in `BuoyTrace.tsx`. Supply a prediction, source, caption, plain-language result and optional reading in the math disclosure. Define symbols and units. Put a labeled plot followed by native controls inside the component.
3. Add the section to `sections` in `src/main.tsx` in reading order. Use a stable unique fragment ID. Check the direct link, Tab order, visible focus, speech, tick spacing and text at 320 and 1280 CSS pixels.
4. Prefer manual exploration. If adding continuous animation, provide keyboard-accessible pause and resume controls. Pause must hold the current sample until input or resume. Respect `prefers-reduced-motion: reduce` by disabling automatic motion and preserving every result through manual controls.
