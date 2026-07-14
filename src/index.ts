import { Hono } from 'hono'
import { cache } from 'hono/cache'
import { cors } from 'hono/cors'

type Bindings = {
  CORS_ORIGIN?: string
  WEATHER_API_KEY: string
  WEATHER_API_LOCATION?: string
  WEATHER_API_CITY?: string
  WEATHER_API_REGION?: string
  WEATHER_API_COUNTRY?: string
}

type CurrentWeatherSummary = {
  last_updated_epoch?: number
  last_updated?: string
  temp_c?: number
  temp_f?: number
  is_day?: number
  condition?: { text?: string; icon?: string; code?: number }
  wind_kph?: number
  wind_dir?: string
  humidity?: number
  precip_mm?: number
  precip_in?: number
  uv?: number
  gust_kph?: number
}

const CURRENT_FIELDS = [
  'last_updated_epoch', 'last_updated', 'temp_c', 'temp_f', 'is_day',
  'condition', 'wind_kph', 'wind_dir', 'humidity', 'precip_mm',
  'precip_in', 'uv', 'gust_kph',
] as const satisfies readonly (keyof CurrentWeatherSummary)[]

function summarizeCurrentWeather(current: Record<string, unknown>): CurrentWeatherSummary {
  const summary: CurrentWeatherSummary = {}
  for (const field of CURRENT_FIELDS) {
    if (current[field] !== undefined) (summary as any)[field] = current[field]
  }
  return summary
}

function resolveWeatherLocation(env: Bindings): string {
  const explicit = env.WEATHER_API_LOCATION?.trim()
  if (explicit) return explicit

  return [env.WEATHER_API_CITY, env.WEATHER_API_REGION, env.WEATHER_API_COUNTRY]
    .map((v) => v?.trim())
    .filter((v): v is string => Boolean(v))
    .join(', ')
}

const app = new Hono<{ Bindings: Bindings }>()

app.use('/current', (c, next) =>
  cors({
    origin: c.env.CORS_ORIGIN?.trim() || '*',
    allowMethods: ['GET', 'OPTIONS'],
  })(c, next)
)

app.use(
  '/current',
  cache({
    cacheName: 'weather-proxy-current',
    cacheControl: 'max-age=3600',
    keyGenerator: (c) => {
      const url = new URL(c.req.url)
      url.searchParams.set('_location', resolveWeatherLocation(c.env))
      return url.toString()
    },
  })
)

app.get('/current', async (c) => {
  const apiKey = c.env.WEATHER_API_KEY?.trim()
  if (!apiKey) return c.json({ error: 'Missing WEATHER_API_KEY.' }, 500)

  const location = resolveWeatherLocation(c.env)
  if (!location) {
    return c.json(
      { error: 'Missing weather location. Set WEATHER_API_LOCATION or WEATHER_API_CITY/WEATHER_API_REGION/WEATHER_API_COUNTRY.' },
      500
    )
  }

  const weatherUrl = new URL('https://api.weatherapi.com/v1/current.json')
  weatherUrl.searchParams.set('key', apiKey)
  weatherUrl.searchParams.set('q', location)

  const response = await fetch(weatherUrl, { headers: { Accept: 'application/json' } })
  const { current } = (await response.json()) as { current?: Record<string, unknown> }

  return new Response(JSON.stringify(summarizeCurrentWeather(current ?? {})), {
    status: response.status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  })
})

app.get('/', (c) => c.json({ status: 'ok' }))

export default app