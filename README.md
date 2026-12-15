# Snapify Gallery

The page a customer opens from the QR code on their photo strip:
`https://<this site>/gallery/<token>`.

It is a rebuild of the earlier gallery page (its source was lost), made from what that
page did: it asks the database for the gallery that belongs to the token, shows the
photos, and lets the customer view, save, download all and share them.

## How it works

- The token in the address goes to the database function **`get_session_gallery(p_share_token)`**
  in the booths' Supabase project, through the public browser key.
- The function answers with `{ session: { created_at }, photos: [{ id, public_url, storage_path, filename, created_at }] }`,
  or `null` when the token does not exist or has expired. **Galleries last 24 hours; the
  database decides that, this page does not.** `null` shows "Session Not Found".
- Pictures are shown from `public_url`. "Save" downloads from the `photobooth-photos`
  bucket (and falls back to `public_url` if that call fails).
- The booth makes the QR code in the kiosk app: `useQRGeneration.ts`. If this page
  moves, that address is the only thing in the kiosk that has to change.

## Set up on Vercel

1. Put this folder in a Git repository (GitHub) and **Add New Project** in Vercel, importing it.
   Vercel detects Vite. `vercel.json` makes every address open the app (without it,
   `/gallery/<token>` is a 404).
2. Under **Settings -> Environment Variables** add, for Production:
   - `VITE_SUPABASE_URL`  (the booths' Supabase project URL)
   - `VITE_SUPABASE_PUBLISHABLE_KEY`  (its public anon key)

   Both are in the kiosk's `.env` under the same names. They are public values.
3. Deploy. Open `https://<your-site>/` (it should say "Snapify Gallery"), then open a link
   from a **fresh** session's QR code, which is under 24 hours old.

## Local use

```
npm install
cp .env.example .env     # then fill in the two values
npm run dev              # http://localhost:5173
npm run check            # the page logic, the database call, the route and the redirect
npm run build            # type check + production build
```

## Small things you may want to change

- `src/config.ts`: `SNOW = false` turns off the snowflakes when the season ends.
- `public/snapify-white.png` is the logo in the header.
