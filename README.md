<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Run the app:
   `npm run dev`

## Online Tools

The public `/tools` page reads published tools from the API. Administrators can add, edit,
publish, reorder, categorize, or remove tools in the dashboard's **অনলাইন টুলস** section.
The tools table is created and seeded with the default catalog on first startup.

The cPanel PHP backend also creates/seeds its `tools` table from
`cpanel-upload/htdocs/backend/config/tools.json` when the public tools endpoint is first used.
The SQL import file includes the corresponding table schema.
