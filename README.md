# African GoGo Tours & Safaris

[Live website](https://africangogo.com/) · [Development history](CHANGELOG.md)

African GoGo is a Southern African tour operator. TimeShift Digital rebuilt its website around the destinations, the team's local knowledge and a direct route from browsing itineraries to sending an enquiry.

## Project highlights

- Responsive travel pages and itinerary cards with a full-screen photo-led introduction.
- Eleven language versions, with a language switcher, translated navigation and locale-specific search metadata.
- Image preloading, cache-aware asset URLs and a service worker for repeat visits.
- Express enquiry handling with validation, rate limiting and SMTP delivery configured through environment variables.

## Run locally

With Node.js 24 LTS, run:

~~~sh
npm ci
npm run check
npm start
~~~

Open [localhost:3000](http://localhost:3000). The site is in [public](public/) and the Express application is in [server.js](server.js). Use [.env.example](.env.example) as the reference for mail configuration if you need to test enquiry delivery with your own SMTP account.

The final front-end commit reflects the deployed `headerright4` files. The accompanying Express source is the latest recovered server archive, `headerfit2`. The current home page was checked byte for byte against the live site.
