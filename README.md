# imadethisforyou

**A private letter, sealed in your browser, opened under a night-lake fireworks sky.**

`imadethisforyou` turns a few honest words into a four-step ritual: write a letter, choose its typeface and fireworks palette, preview the exact show, and seal it into one private link and one QR card. The receiver sees a live real-time fireworks scene over a mountain lake, with the letter revealing slowly in the shore band just above a quiet `fireworks.py` code card. When the timer runs out, the show closes on its own.

Built with **Next.js (App Router) + TypeScript + Tailwind CSS**. Ready to push to GitHub and deploy on Vercel with no environment variables and no manual setup.

---

## The four views

| Route | View | What happens |
| --- | --- | --- |
| `/` | **Write** | Message textarea with character counter and length warning, optional `For` / `From` names, typeface selector (Editorial Serif, Handwritten Script, Clean Sans, Monospace), fireworks palette selector, expiry selector (`30m` / `1h` / `4h`, default `1h`), live miniature preview, and **Preview Experience**. |
| `/preview` | **Sender preview** | Plays the exact receiver show, including the optional names, the chosen font, the letter band, the code card, and the `© Ronisiful` footer. Controls: **Back to Edit**, **Replay Animation**, **Encrypt & Generate Link**. |
| `/send` | **Sealed link & QR** | Encrypts the payload in the browser, shows the copyable link, a live countdown, the `30m` / `1h` / `4h` badge, a scannable QR code, and **Download QR Card (PNG)**. |
| `/r` (alias `/view`) | **Receiver reveal** | Reads the hash fragment, decrypts with Web Crypto, checks `Date.now() < expiresAt`, and either plays the full reveal with a top-right `Expires in …` countdown and an optional sound toggle, or renders a calm closed screen. |

Any expired, malformed, incomplete, or tampered link shows the same quiet closing screen — *“you’re late, the fireworks show is over”* — with a subtle button to create a new show. No letter data is passed to that screen.

---

## Design and the fireworks engine

The visual language comes from the reference `fireworks.py` renderer:

- Deep midnight sky fading toward an indigo horizon, with twinkling stars and coloured haze from live bursts.
- Far and near mountain ridges that occlude sparks, carry a dot-matrix grain, and catch **dynamic rim light** from active fireworks.
- A six-tier **pagoda silhouette** on the left shore, traced with warm edge light.
- Multi-shell physics: closed-form linear drag and gravity, golden-spiral sphere bursts projected to 2D, a dim inner layer, beaded tails, twinkling burnout, **senrin** child bursts, and pearl **crackle** splits.
- A mirrored, compressed, rippling **lake reflection** made from horizontal strips, plus additive shimmer dashes that borrow the colour of the light above them.
- Additive glow sprites for multi-scale bloom, with white-hot cores and coloured halos.
- Palettes taken from the reference’s linear-RGB tables: gold, pearl, copper, ice, rose, magenta, violet, teal, and amber. Display values use the same `1 / 1.9` gamma curve.

Four presets are available:

1. **Gold & Pearl** — warm gold, soft pearl, amber sparks.
2. **Rose & Magenta** — velvet rose, bright magenta, violet afterglow.
3. **Ice & Violet** — glacier ice, cool violet, pearl and teal glints.
4. **Amber & Copper** — low amber, glowing copper, gold and teal sparks.

The letter band sits in the lower-water / shore zone directly above the `fireworks.py` card. It has a translucent dark glass backing so text stays crisp over the reflection without hiding the scene. The code card types itself in sync with the letter reveal, followed by the caption *“one night by the water”*. The site footer is separated by a thin divider and carries the muted monospace credit `© Ronisiful` on the left.

The engine lives in [`lib/fireworks-engine.ts`](lib/fireworks-engine.ts) and is a pure Canvas 2D renderer — no Python backend, no video, no heavy graphics library. It pauses work in hidden tabs and rebuilds deterministically on resize and theme changes.

---

## Privacy architecture

This project deliberately has **no `/api` routes, no database, no server functions, no cookies, and no analytics**.

1. **Draft** — While you write and preview, the draft is kept only in `sessionStorage` under `imadethisforyou.draft.v1`. It is scoped to the current tab and disappears when the tab closes. It is never sent to a server.
2. **Seal** — On `/send`, the payload `{ message, forName?, fromName?, fontKey, themeKey, createdAt, expiresAt }` is serialized to JSON, compressed with `lz-string`, encoded as UTF-8, and encrypted with **AES-256-GCM** using the browser’s native Web Crypto API. A fresh 256-bit key and a fresh 96-bit IV are generated for every letter. The 128-bit GCM authentication tag is part of the ciphertext.
3. **Link** — The encrypted bytes are `IV || ciphertext`, encoded with base64url and put in the hash fragment:

   ```text
   https://your-domain/r#v1=<base64url(iv || ciphertext)>&k=<base64url(raw key)>
   ```

   Browsers do **not** send the fragment (everything after `#`) in HTTP requests. The server only serves the static page and JavaScript; it never receives the ciphertext or the key. The key exists only in the link you share.
4. **Reveal** — On `/r` (or `/view`), the page reads `window.location.hash`, imports the key, decrypts and verifies the ciphertext, decompresses the JSON, validates it, and compares `Date.now()` with `expiresAt`. Any failure is treated as invalid. Expired or invalid payloads are never placed in React state or rendered.
5. **QR card** — The scannable QR code and the downloadable PNG card contain only the link, the palette, and the show length. They never show the message or either name.

**What the host can see:** like any website, the hosting provider sees requests for the page and static assets, along with normal connection metadata (IP address, user agent, time). It does not see the URL fragment, the decrypted letter, or the key. There is no tracking script in this project.

**Who can open a link:** anyone who has the full link (or scans the QR code) before it expires can read the letter, because the key travels inside the link. Send it through a channel you trust, and remember that link previews in some chat apps fetch the page — they still never see the fragment.

**Browser requirements:** Web Crypto and `crypto.subtle` require a secure context: HTTPS on Vercel, or `http://localhost` during local development.

---

## Expiry, clock skew, and why there is no server timer

The `30m` / `1h` / `4h` choice is stored as `expiresAt` inside the encrypted payload. Expiry is enforced entirely on the receiver’s device with `Date.now() < expiresAt`.

- **Clock skew disclaimer:** because the check uses the receiver’s local clock, a device whose clock is wrong can make a show appear to end earlier or later than intended. When the countdown reaches zero while open, the page clears the fragment from the address bar and switches to the closing screen. When a link is already expired at open, the same screen appears.
- **A courteous lock, not a cryptographic time lock:** because the key and ciphertext are both in the link, a technically determined person who saved the link could still decrypt it later with a modified client or a rolled-back clock. Client-side expiry is a promise and a graceful ending, not tamper-proof digital-rights management. Do not use it for secrets that must become unreadable forever.
- **Optional Redis / KV TTL:** if you ever need strict, server-enforced expiry, add a small key-value store such as Vercel KV, Upstash Redis, or Cloudflare KV:
  1. Generate a random `showId`; store `showId → { iv, ciphertext }` with the store’s native TTL (`EX 1800`, `3600`, or `14400`).
  2. Keep only `#s=<showId>&k=<base64url key>` in the fragment, so the key still never reaches the server.
  3. On open, fetch the ciphertext by `showId`; a missing key returns HTTP 410 Gone and the same closing screen.
  4. Never store plaintext, names, or the key server-side. The store enforces time even if a receiver’s clock is wrong.

  This repository intentionally does **not** include that backend: zero server storage is the default design. Adding it would require a storage service and environment variables.

If you add server-side TTL, also consider rate limiting by IP and stripping referrers. Those are not needed for the client-only design here.

---

## Tech stack

- [Next.js 15](https://nextjs.org/) (App Router) + React 19 + TypeScript (strict)
- [Tailwind CSS 3.4](https://tailwindcss.com/)
- [`qrcode`](https://www.npmjs.com/package/qrcode) for QR generation
- [`lz-string`](https://www.npmjs.com/package/lz-string) for URL-safe compression
- Browser-native Web Crypto API (`AES-GCM`, 256-bit key)
- Web Audio API for the optional, off-by-default ambient pad and chimes
- Google Fonts (Cormorant Garamond, Caveat, Manrope, JetBrains Mono) loaded over HTTPS with local fallback stacks

---

## Getting started

Requires **Node.js 20.9 or newer**.

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Quality checks:

```bash
npm run lint       # ESLint via eslint-config-next
npm run typecheck  # tsc --noEmit
npm run build      # production build
npm run start      # serve the production build on localhost:3000
```

All three checks pass with zero errors.

---

## Deploy to GitHub and Vercel

No environment variables, databases, or build overrides are needed.

### 1. Push to GitHub

Create an empty repository named **`imadethisforyou`** on GitHub (do not add a README or `.gitignore` there), then from the project folder:

```bash
git init
git add .
git commit -m "Initial commit: imadethisforyou"
git branch -M main
git remote add origin https://github.com/<your-username>/imadethisforyou.git
git push -u origin main
```

If this folder already has a Git repository, replace `git init` with `git remote add origin …` (or update the existing `origin`).

### 2. Import into Vercel

1. Sign in to [vercel.com](https://vercel.com) and choose **Add New → Project**.
2. Import the **`imadethisforyou`** repository.
3. Keep the detected defaults: Framework Preset **Next.js**, Install Command `npm install`, Build Command `npm run build`, Output Directory `.next`.
4. Leave **Environment Variables** empty.
5. Click **Deploy**.

Vercel gives you an HTTPS URL, so Web Crypto works immediately. Share links use the current origin (`https://<your-domain>/r#v1=…&k=…`), so they work from the Vercel domain or any custom domain you attach later.

### 3. CLI alternative

```bash
npx vercel        # preview deployment
npx vercel --prod # production deployment
```

Every route is client-rendered inside a static/serverless Next.js page; there are no API routes and no server-side data.

---

## Project structure

```text
app/
  layout.tsx            fonts, metadata, viewport
  globals.css           Tailwind layers + design tokens and letter styles
  page.tsx              /          Write view
  preview/page.tsx      /preview   Sender preview
  send/page.tsx         /send      Sealed link + QR card
  r/page.tsx            /r         Receiver reveal
  view/page.tsx         /view      Alias of /r
  not-found.tsx         404
  icon.svg              favicon
components/
  HomeClient.tsx        composer, live preview, how-it-works, privacy
  MiniPreview.tsx       mini live fireworks + live-font letter preview
  FireworksCanvas.tsx   React wrapper for the engine
  Experience.tsx        shared receiver/preview show, reveal, countdown, sound
  CodeCard.tsx          the typed fireworks.py card
  PreviewClient.tsx     preview toolbar + Experience
  SendClient.tsx        encryption handoff, link, countdown, QR, download
  ReceiverClient.tsx    fragment read, decrypt, expiry, closed screen
  screens.tsx           loading, closed, empty states
  SiteFooter.tsx        thin divider + © Ronisiful
  Wordmark.tsx, Icons.tsx
lib/
  fireworks-engine.ts   canvas night-lake renderer
  palette.ts            linear + display palettes from fireworks.py
  themes.ts             four fireworks presets
  fonts.ts              four typefaces
  types.ts              draft/payload types, limits, expiry options
  draft.ts              sessionStorage draft helpers
  crypto.ts             compress + AES-256-GCM seal/open, link builder
  qr-card.ts            1080 × 1350 PNG invitation card
  audio.ts              Web Audio ambient pad + pentatonic chimes
  format.ts             countdown and expiry formatting
hooks/
  useCountdown.ts       live countdown
```

---

## Limits and edge cases

- **Message limit:** 2,000 characters. Line breaks are preserved. Outer whitespace is trimmed before sealing.
- **Long-letter warning:** above 1,000 characters the composer shows a clear amber notice explaining that the link and QR code grow with every word and that some messaging apps trim very long links.
- **QR capacity:** QR codes use error correction level L (up to 2,953 bytes in byte mode at version 40). Normal prose compresses well, so most 2,000-character letters fit comfortably. If a particular letter is too long or too random to fit a QR code, `/send` keeps the copyable link and shows a clear message instead of a broken QR image; the PNG download is disabled in that case.
- **Names:** `For` and `From` are optional and capped at 40 characters. When empty, they are omitted from the payload and no placeholder is rendered.
- **Tampering:** AES-GCM authenticates the ciphertext. Changing any byte in `v1` or `k` makes decryption fail, which produces the closing screen.
- **Long letters in the band:** the typewriter reveal adapts its speed and the letter band reduces its type size for longer messages. The scene uses a minimum of `100svh`; long letters extend downward while the painting stays anchored near the top of the page.
- **Audio:** off by default. Sound starts only after you press the speaker button, and stops when you leave the view.
- **Reduced motion:** decorative entrance animations are disabled via `prefers-reduced-motion`.

---

## License

[MIT](LICENSE) © 2026 Ronisiful.

You are free to use, copy, modify, merge, publish, distribute, sublicense, and sell copies of this software, provided the copyright notice and permission notice are included. The software is provided “as is”, without warranty of any kind.

Inspired by the look, motion, and palettes of the reference `fireworks.py` script. Fonts are provided by Google Fonts under their respective open licenses.
