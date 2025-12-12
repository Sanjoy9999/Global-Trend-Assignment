# Global Trend – DummyJSON Carts API

A small Express API that fetches carts from the public [DummyJSON](https://dummyjson.com/carts) service, applies filters, caches responses, and serves list/detail endpoints. Data is cached in-memory and can fall back to the bundled `data.json` snapshot if the upstream API is unavailable.

## Quick Start

1. Install deps (pnpm preferred):
   ```bash
   pnpm install
   # or: npm install
   ```
2. Copy `.env.example` below into a new `.env` (optional) and adjust values.
3. Run the server:
   ```bash
   pnpm dev   # reload on changes
   # or
   pnpm start
   ```
4. Open `http://localhost:5000/` (or your `PORT`).

## Environment Variables

| Name | Description | Default |
| --- | --- | --- |
| `PORT` | Server port | `5000` |
| `ORIGIN` | CORS allow-origin value | `*` |
| `MONGODB_URI` | Optional. If provided, the app will connect to MongoDB on start. If absent, it skips DB connection. | *(none)* |
| `DUMMY_API_BASE` | Upstream API base URL | `https://dummyjson.com` |
| `CACHE_TTL_MS` | In-memory cache TTL in ms | `300000` (5 minutes) |
| `REQUEST_TIMEOUT_MS` | Upstream request timeout in ms | `8000` |

`.env.example`:
```env
PORT=5000
ORIGIN=*
MONGODB_URI=
DUMMY_API_BASE=https://dummyjson.com
CACHE_TTL_MS=300000
REQUEST_TIMEOUT_MS=8000
```

## API Endpoints

- `GET /carts`
  - Query params:
    - `limit` (number, default 10)
    - `page` (number, default 1)
    - `userId` (string | number, optional)
    - `minTotal` (number, optional)
    - `maxTotal` (number, optional)
    - `search` (string, optional; matches product titles, case-insensitive)
  - Response: `{ data: Cart[], pagination, source }`

- `GET /carts/:id`
  - Path param: `id` (positive integer)
  - Response: `{ data: Cart, source }`

Root health check: `GET /` → `"Server is running..."`

## Filters & Behavior

- Filtering is applied after fetching the upstream page (or fallback snapshot). Use `page`/`limit` for pagination.
- `search` matches any product title inside a cart.
- `userId`, `minTotal`, `maxTotal` filter carts by their aggregate fields.

## Error Handling

- Network failures, timeouts, and invalid upstream responses automatically try the bundled `data.json` snapshot.
- If both upstream and fallback fail, the API returns a descriptive 500.
- Bad input returns 400 with a helpful message.

## Caching & Data

- In-memory cache keyed by endpoint + query params with configurable TTL (`CACHE_TTL_MS`).
- Fallback snapshot lives at `data.json` (public DummyJSON carts dump).
- Optional MongoDB connection is initialized when `MONGODB_URI` is set; the current endpoints do not persist to DB but the connection is in place for extensions.

## Sample Requests

- List carts for `userId=33`, limit 5:
  ```bash
  curl "http://localhost:5000/carts?userId=33&limit=5"
  ```
- Search carts containing products with "iphone" in the title:
  ```bash
  curl "http://localhost:5000/carts?search=iphone"
  ```
- Get cart by id:
  ```bash
  curl "http://localhost:5000/carts/2"
  ```

## Assumptions & Notes

- DummyJSON `carts` endpoints are the primary data source; `data.json` is used as an offline/cache fallback.
- CORS is permissive by default (`ORIGIN=*`); tighten as needed.
- This is a lightweight exercise project; authentication and write operations are intentionally omitted.
