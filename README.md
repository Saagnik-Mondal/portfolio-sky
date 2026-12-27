# Portfolio, above the clouds

My portfolio, told as one day in the sky. Live at https://saagnik-mondal.github.io/portfolio-sky/

- Run it: `npm run dev`. Build it: `npm run build`.
- One day passes as you scroll: stars write the name at night, the camera flies through the dot of its i into the sunrise, five AI systems are shown working, then dusk (research) and night (contact).
- `src/sky/` draws the sky: `shaders.ts` (clouds, light, stars), `engine.ts` (WebGL), `day.ts` (the colours of each hour).
- `src/Home.tsx` is the main page, `src/Case.tsx` the page for one project (`/work/<id>`).
- `src/demo/` holds the five small apps and `src/data/portfolio.ts` the words and numbers. The numbers are real results from the projects.
- `public/people/*.webp` are INCLUDE dataset clips (AI4Bharat, CC BY 4.0) with the background removed and faces softened; keep the credit on the ISL Call page.
- No 3D sky on a device: a still gradient is shown and everything else works. Reduced motion: no opening, no flying.

## The letter at the end

`src/Letter.tsx` is the message form. `src/Owl.tsx` is the owl, and `src/flight.ts`
is what happens on Send: the letter folds, gets its seal, and the owl flies off with it. Messages are emailed by
[Web3Forms](https://web3forms.com): put its free access key in `.env.local` as `VITE_WEB3FORMS_KEY` (see `.env.example`).
On GitHub the key is a repository secret with the same name. Without a key, Send opens the visitor's mail app instead.

## Putting it online

Every push to `main` builds the site and puts it on GitHub Pages (`.github/workflows/deploy.yml`). After changing the
custom domain in Settings, run that workflow once more so the links match the new address.
