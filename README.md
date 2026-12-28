# React Rescue Lab

An interactive debugging portfolio demo showing how common frontend problems can be reproduced, diagnosed, repaired and regression-tested. Each case includes a **Before** mode with an intentional defect and an **After** mode with a working repair.

This is an original, AI-assisted portfolio demonstration, not paid client work. All records are fictional; the API responses, timings and form submissions are local simulations. No real customer data or credentials are used.

## Preview

Screenshots captured from the built application in a real headless Chromium session.

![Fixed responsive layout on desktop](docs/desktop-after.png)

[Broken layout before repair](docs/desktop-before.png) · [Mobile page after repair](docs/mobile-after.png)

## Try it locally

Requires Node.js 22.12+ and npm.

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. Pick a case in the sidebar, reproduce the failure in **Before**, then switch to **After** and repeat the same steps. The reset button restores each demo to its starting state.

```sh
npm test       # built-in Node regression suite
npm run build  # production build
npm run preview -- --port 4379 --strictPort
```

## Cases

| Case | Reproduction | Repair | Acceptance check |
| --- | --- | --- | --- |
| Responsive layout | Mobile viewport with hard-coded card width | Fluid sizing and a stacked narrow-screen layout | No overflow; primary action reachable |
| API failure | Simulated HTTP 503 misreported as an empty list | Status and payload checks; loading, error and retry states | Clear error; retry loads three tickets |
| Race condition | Slow keyboard search overwrites faster mouse search | Request generation guard | Latest query and results remain consistent |
| Form validation | Empty contact form claims success | Normalize, validate, show field errors, focus first error | Invalid form blocked; valid sample accepted |

### Architecture

- React 19 components with local hooks and predictable reset behavior
- Vite production bundling
- Native CSS responsive layout and a visual viewport simulator
- Pure helpers in `src/model.mjs` shared by the interactive demo and tests
- Simulated asynchronous responses with deterministic latency; no external API calls
- Keyboard-friendly buttons and forms, labeled inputs, accessible error and status feedback

```
src/
  main.jsx          # interactive cases and UI
  model.mjs         # validation, data fixtures, response/request helpers
  styles.css        # app styling and responsive/overflow reproduction
tests/
  model.test.mjs    # core regression tests
  browser_smoke.py  # optional browser-driven checks against built app
```

## Repeat the regression tests

`npm test` runs 12 core tests using Node's built-in test runner; no extra test framework is needed. The GitHub Actions workflow runs this suite and the production build on pushes and pull requests.

The optional browser smoke test drives the production preview: responsive viewport before/after, HTTP 503/retry, stale response, validation, and mobile page overflow. It requires Python Playwright and Chromium. Start the production preview first, then:

```sh
python -m pip install playwright
python -m playwright install chromium
BASE_URL=http://127.0.0.1:4379/ python tests/browser_smoke.py
```

If using a system Chromium executable, set `CHROMIUM_PATH` to its path. Set `SCREENSHOTS=1` to save screenshots from the actual running application under `docs/`.

## Verification results

Verified on Node.js 24: 12/12 unit tests passed, Vite production build succeeded, and npm audit reported no vulnerabilities. Browser smoke test passed all five groups in Chromium 140, including actual mobile overflow measurements and all four before/after cases, with no uncaught page errors. Browser coverage is limited to Chromium; Safari and Firefox were not exercised.

## Scope

These deliberately small, inspectable cases illustrate debugging workflows, not a production ecommerce or support system. Before/After modes are intentionally kept together to teach the difference. For real service integrations, add backend validation, error monitoring, cancellation as appropriate and integration tests for the actual API.
