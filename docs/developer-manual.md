# Developer Manual

## Getting Started

SafeRoute uses Node.js, Express, and Supabase for its
backend. Crime data is collected from the Prince George's
County public crime API.

To download the project, run:

```bash
git clone https://github.com/debo1495/INST377-Final-Project.git
cd INST377-Final-Project
npm install
```

Make sure Node.js is installed before running these commands.
Node.js 22 is recommended.

## Database Setup

Create a Supabase project and run the following SQL:

```sql
CREATE TABLE saved_locations (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    location TEXT NOT NULL UNIQUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE saved_locations ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.saved_locations FROM anon, authenticated;

GRANT SELECT, INSERT, UPDATE
ON public.saved_locations TO service_role;

GRANT USAGE, SELECT
ON SEQUENCE public.saved_locations_id_seq TO service_role;
```

Create a `.env` file in the project folder and add your
Supabase URL and secret key.

```env
SUPABASE_URL=your_project_url
SUPABASE_KEY=your_secret_key
```

Keep this file private and do not upload it to GitHub.

## Running the Application

Open the terminal in the project folder and run:

```bash
node index.js
```

The application runs at http://localhost:3000.

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/crimes | Gets crime data from the county API. |
| GET | /api/locations | Gets saved locations from Supabase. |
| POST | /api/locations | Saves a location to Supabase. |

The crime endpoint supports 7-day and 30-day filters.
The saved locations feature does not allow duplicate entries
and supports six predefined cities.

## Testing

We tested the endpoints by running the server locally
and checking the returned data.

```bash
curl http://localhost:3000/api/crimes?days=30

curl http://localhost:3000/api/locations

curl -X POST http://localhost:3000/api/locations \
-H "Content-Type: application/json" \
-d '{"location":"College Park"}'
```

All three endpoints returned the expected data during
initial testing. There are currently no automated tests.

## Deployment

Import the GitHub repository into Vercel and add
SUPABASE_URL and SUPABASE_KEY under environment variables
before deploying.

## Known Limitations

- Crime data is not always up to date.
- Some incidents may have missing location information.
- Saved locations are shared between users.
- The crime API returns a maximum of 5,000 records.

## Future Improvements

- Add user accounts and personal saved locations.
- Support more locations.
- Improve crime filters and map functionality.
- Add automated testing.