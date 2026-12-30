# Connected Systems — Next.js

Seven routes: `/`, `/about`, `/subsidiaries`, `/services`, `/why-us`, `/careers`, `/contact`. The Arabic versions are the same routes under `/ar`; their words are in `app/ar.ts` and their styles in `app/rtl.css`.

Requires Node.js 20+. Run `npm install`, then `npm run dev`, and visit http://localhost:3000. Production: `npm run build` and `npm start`.

Rebuilt from the supplied desktop PNG exports because the Figma Sites file was inaccessible through the connector. The original standalone logo is included; subsidiary logos and portions of the hero/contact artwork are cropped from the supplied exports. The hero composition, font, icons and mobile layouts are approximations; replace with original design assets when available. Social URLs were not supplied and are not fabricated. The Connect form sends through Resend (`app/api/contact`, settings in `.env.example`); until its key is set the form says plainly that nothing was sent. Company addresses are in `app/company-sites.ts`.

## V2 – original Figma Sites assets
Original hero JPEG, transparent infinity artwork and five service icons extracted from the supplied .site archive. Subsidiary logos remain from the screenshot exports. Layout is reconstructed from screenshots; native canvas.fig binary was not decoded.
