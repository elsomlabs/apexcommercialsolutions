# Apex Commercial Solutions website

Open `site/index.html` in a browser, or run `node serve.mjs` and visit http://localhost:4450.
Everything the site needs is inside `site/`: upload that folder to any static host.

## Before launch

Edit `site/assets/js/config.js`. Blank values stay hidden on the site.

- `formEndpoint`: where estimate requests are sent (a form service that accepts a JSON POST). While blank, the forms open a pre-written email to the estimates address instead.
- `responseTime`, `hours`, `qualityChecks`, `guaranteeTerms`, `insured`: these were bracketed placeholders in the original copy.
- The phone number is (555) 555-0142, as supplied. Replace it in the four HTML files and `assets/js/forms.js` if it is a stand-in.
- `og:image` needs the full web address once the domain is known.

## Design references (Awwwards)

Layout and motion ideas only. No code, text, images or fonts were taken from these sites.

- White Desert (Site of the Day): animal-led full-screen hero with giant condensed type
- Monument (Site of the Day): oversized type, panel wipes, stacked contact bands
- Sweet Tape (Site of the Day): scroll-driven giant words
- Clean Lines Painting (nominee): how a trades business leads visitors to a quote

`docs/original-badger.jpg` is the supplied mascot image, used in step 3 of "How it works" and as the reference for the generated badger scenes.

`docs/logos/` holds the three Apex Cleaning Solutions logo options (transparent PNGs). They are not used on the site yet.
