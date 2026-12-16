# Loop Fashion

Vue 3, TypeScript, Vite, Vue Router, and Tailwind CSS. Use Node.js 24 and npm.

```sh
npm ci
npm run dev
npm run build
npm run preview
```

For a static deployment, publish `dist/` and configure the host to serve `index.html` for application routes. The current build is a frontend demo and should be shared as a demo.

## Demo walkthrough

- Open Explore to scroll through the home feed, choose a matching outfit, and find its shops. The shop results can be searched independently of the general shop directory.
- Sign up with a sample email and a password of at least eight characters. Use `123456` for OTP, create a profile, and choose favourite hashtags before entering Explore. Revisit the hashtags from the account menu.
- Use the Shop search bar to filter the loaded list in the browser. Rosy Glow includes a New in filter and item previews. Sign in with `business@loop.example` and a non-empty sample password to open Rosy Glow as the demo owner and use Edit page.
- Use Contact to validate a sample submission. In a signed-in session, Fit Check previews a photo and suggests outfits for the selected occasion and style. Optional body metrics are available from Fit Check and the account menu.
- Demo profile and authentication state live in memory and reset when the tab reloads. Demo messaging and Google sign-in are simulated. Use sample data during the demo.

## Java API integration

`src/services/contracts.ts` defines the frontend operations. Implement the real adapter behind `src/services/index.ts` once the Java base URL and OpenAPI contract are available. Map account and profile responses, OTP challenges, body metrics, outfit-specific shop matches, and storefronts there. Follow the backend contract for sessions, Google sign-in, and multipart uploads. Storefront edit permissions must come from the backend, with ownership enforced server-side. Replace the in-memory demo session before a live release.

The landing and feed use 14 distinct photos from the supplied Telegram archive, stored as WebP files. Other images came from the supplied design exports. Replace flattened extractions with original approved assets when available. The project uses Lexend and Source Serif 4 as visual matches for the exported screens.
