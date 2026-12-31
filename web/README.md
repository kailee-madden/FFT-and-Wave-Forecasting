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

## Publish the guide

Before merging, select **GitHub Actions** as the source in [Settings → Pages](https://github.com/kailee-madden/FFT-and-Wave-Forecasting/settings/pages).
In Settings → Environments → github-pages, restrict deployments to the selected branch `main` only.
Keep **Web build and tests** as the required check.

[Web CI](../.github/workflows/web.yml) runs **Web build and tests** on pull requests, merge groups and pushes to main.
On the PR, check that tests pass and both **Upload tested Pages site** and **Deploy to GitHub Pages** are skipped.
On a successful push still at the tip of main, the workflow checks that `web/dist/index.html` is nonempty
and uploads `web/dist`. **Deploy to GitHub Pages** publishes that run’s artifact without rebuilding.
Production runs are serialized. Only deployment has Pages write and identity token permissions.

After merging, compare the run SHA with main and check the deployment URL.
Open [Reading waves](https://kailee-madden.github.io/FFT-and-Wave-Forecasting/) in a fresh browser.
Reload `#buoy-trace`, `#wave-superposition`, `#buoy-measurements` and `#fourier-analysis` under that path.
Check that scripts, styles and the coast image load and try both sampling controls.
Tab from the fourth heading to the test frequency slider. Step from two to three cycles and check for a 1.00 m peak at 0.125 Hz. Continue to six cycles to reveal 0.50 m at 0.250 Hz.
Record the SHA, URL and results in the PR. Locally, `npm test` previews the build under the same project path.

If publication fails, inspect the failed step and check the Pages source and environment restrictions.
Fix the cause and rerun all jobs on the current main push to regenerate the tested artifact.
Stale reruns skip upload. For a content regression, restore the last good web files through a reviewed
pull request, keeping deployment enabled. If the first release must be withdrawn, unpublish it in Settings → Pages.
