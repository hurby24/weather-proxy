# Weather Proxy

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/hurby24/weather-proxy)

A small Cloudflare Worker + Hono proxy for WeatherAPI current weather.

## Env vars

Use `.dev.vars.dev` for local development and Cloudflare Worker secrets for deployment.

- `WEATHER_API_KEY`: required. Example: `someapikeyidk`
- `WEATHER_API_LOCATION`: required if you use a full location string. Example: `London, United Kingdom`
- `WEATHER_API_CITY`: optional. Example: `London`
- `WEATHER_API_REGION`: optional. Example: `City of London, Greater London`
- `WEATHER_API_COUNTRY`: optional. Example: `United Kingdom`
- `CORS_ORIGIN`: optional non-secret env var. Example: `*`

## Response

`GET /current` returns a JSON object with only these fields from WeatherAPI's `current` data:

- `last_updated_epoch`
- `last_updated`
- `temp_c`
- `temp_f`
- `is_day`
- `condition.text`
- `condition.icon`
- `condition.code`
- `wind_kph`
- `wind_dir`
- `humidity`
- `precip_mm`
- `precip_in`
- `uv`
- `gust_kph`

All location data removed.