# Motorpool frontend

React and Vite interface for the Cars API.

## Run locally

1. Copy `.env.example` to `.env` and set `VITE_API_BASE_URL` to the API origin.
2. Install dependencies with `npm install`.
3. Start the development server with `npm run dev`.

The app loads all cars from `/api/cars` and uses the API's available and sold
routes for status filters. Enter one Unicode letter in “Make starts with” to
use `/api/cars/starts-with/{letter}`; the selected status is then filtered
locally on those results. Clear the initial to return to the status routes.
Invalid initials are not sent to the API. The current view refreshes after a
status update.

Run `npm run build` to create the production bundle.
