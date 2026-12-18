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

`src/services/contracts.ts` defines the frontend operations. `src/services/authApi.ts` connects email registration, OTP verification and resend, login, token refresh and logout to the Java authentication API. Copy `.env.example` to `.env.development.local` for local development, then restart Vite. The local backend listens at `http://localhost:8081/api/v1`; its test SMTP mailbox accepts `@loop-otp.test` addresses. For Vercel, set `VITE_API_BASE_URL` to the deployed backend's HTTPS API prefix and rebuild. The backend must allow the deployed frontend origin in its CORS configuration.

Authentication tokens are held in memory and reset on reload. With no API URL configured, the existing frontend demo remains available. In API mode, `src/services/contentApi.ts` connects profile create/read/update (multipart), favourite hashtag read/add/remove, public hashtag and post lists, and public shop directory and storefront details. Shop creation and contact edits use the page API for shop-owner accounts. Profile IDs are remembered in this browser after creation because the current server has no lookup by authenticated user; this is required for cross-device profile access. Profile photo upload uses the backend multipart endpoint, whose external storage must be verified separately.

The current post response supplies an image-server ID rather than image URLs, so the feed displays an unavailable-photo state when needed. The local database may have no published outfits or shops. The server does not currently expose outfit-to-shop matching, shop image upload, product listings, Google sign-in or direct Fit Check recommendations. Fit Check can filter available posts by hashtags; body metrics and contact remain preview services. Confirm the `USER` registration role, shop-owner authorization, and response contract with the deployment team before switching URLs.

The landing and feed use 14 distinct photos from the supplied Telegram archive, stored as WebP files. Other images came from the supplied design exports. Replace flattened extractions with original approved assets when available. The project uses Lexend and Source Serif 4 as visual matches for the exported screens.
