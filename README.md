# OpenQuote

A small, offline-first quote and simple bill generator for local shops, independent sellers, and service providers. No accounts, third-party dependencies, analytics, or data uploads. No private business data is included. The demo is entirely fictional.

## Features
- Simple bills and quotations, optional units/packs, decimal quantity and editable rates.
- Currency choices for INR, USD, EUR, GBP and AED; optional percentage tax (tax excluded from entered prices).
- Integer minor-unit arithmetic with deterministic, half-up rounding per line.
- Live print-ready preview, browser PDF printing, and multi-page 1500 × 2120 PNG exports.
- Optional local draft storage, explicit forget action, JSON export/import.
- Installable offline-first PWA on compatible HTTPS browsers. First load needs a connection; local browser support varies.

## Run locally
Open `index.html` in any modern browser, or serve files with a local HTTP server:

```sh
python3 -m http.server 8080 --directory .
```

Visit http://localhost:8080. No build or dependencies required. For GitHub Pages, set the publication directory to the repository root. Don't publish real customer documents or backups.

## Validate
```sh
node --test core.test.js
node --check app.js
```

For UI checks: verify a blank draft, fractional quantity, optional unit, tax, long item list, JSON round-trip, print preview and photo download at a 320 px viewport. Physical-device sharing and print behavior depend on browser capabilities.

## Privacy and limitations
The document is generated in the browser; draft persistence is opt-in and is local to the browser. Do not store confidential information on shared devices. Exported PDFs, images and JSON are your responsibility. OpenQuote does not sync to other devices, verify tax law, generate statutory invoices, or transmit orders. Optional tax is plain arithmetic, not jurisdiction-specific tax advice. Check all output before sending.

## Contributing
Report reproducible bugs with a fictional example and browser/version. Do not include personal or business customer data. Accessibility, numeric precision, translations, mobile exports and documentation improvements are welcome. Keep the app dependency-free where possible; test any contribution.

## License
MIT. See LICENSE.
