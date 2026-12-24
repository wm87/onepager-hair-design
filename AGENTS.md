## Development

When starting the dev server, use background mode:

```
astro dev --background
```

Manage the background server with `astro dev stop`, `astro dev status`, and `astro dev logs`.

## Quality gates

Run before finishing a change:

```
npm run verify
```

It runs formatting, linting, type checks, unit tests and browser tests. Browser tests run against the production build because the CSP is only active there.

## Conventions

- Content lives in `src/data/*.json` and is validated by `src/data/schema.ts`. Read it only through `src/lib/content.ts`; never hard-code salon data in components.
- Photos belong in `src/assets/images/` and are referenced by relative path via `getBild()`.
- Domain terms and UI text are German, technical terms English.
- Booking rules (opening hours, holidays, durations, free slots) are pure functions in `src/lib/` with unit tests; `src/scripts/terminbuchung.ts` only renders them. Dates are `YYYY-MM-DD` strings in salon local time, never `Date` objects. `tests/unit/gegenprobe.test.ts` recomputes free slots independently; never adapt it just to make it pass.
- The hair is drawn by `src/scripts/haarzeichner.ts` (WebGL 2, no library) and loaded with `import()` only when it scrolls into view. The hero must stay free of it. `src/lib/look.ts` maps a look to a bookable service; prices depend on today's hair length, never on the cut.
- Client scripts must not import `src/data/schema.ts` at runtime (it pulls in Zod); use `import type`.
- Motion only moves elements and never hides text, and it stays inside `prefers-reduced-motion: no-preference`.
- No third-party requests before consent. New embeds use `ConsentEmbed.astro`, and their origin must be added to `frame-src` in `astro.config.mjs`.
- No inline `style` attributes; the CSP blocks them.
- Internal links and files from `public/` go through `withBase()`, because the demo runs in a subfolder on GitHub Pages.
- Job names in `.github/workflows/ci.yml` are required checks on `main`. Renaming one blocks merging until the ruleset is updated.
- Component styles are scoped in the `.astro` file. `src/styles/global.css` holds tokens and shared building blocks only.

## Documentation

Full documentation: https://docs.astro.build

Consult these guides before working on related tasks:

- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Using React, Vue, Svelte, or other framework components](https://docs.astro.build/en/guides/framework-components/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)
- [Adding styles or using Tailwind](https://docs.astro.build/en/guides/styling/)
- [Supporting multiple languages](https://docs.astro.build/en/guides/internationalization/)
