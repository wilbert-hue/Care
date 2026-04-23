/**
 * Canonical geography tree for UI ordering (regions + sub-geographies in display order).
 * Aligned with dashboard geography drill-down: NA → EU → APAC → LatAm → Middle East → Africa.
 */
import type { GeographyDimension } from './types'

export const CANONICAL_REGION_ORDER = [
  'North America',
  'Europe',
  'Asia Pacific',
  'Latin America',
  'Middle East',
  'Africa',
] as const

/** Region → sub-geography keys (must match data `record.geography` strings). */
export const DEFAULT_REGION_TO_COUNTRIES: Record<string, string[]> = {
  'North America': ['U.S.', 'Canada'],
  Europe: ['U.K.', 'Germany', 'Italy', 'France', 'Spain', 'Russia', 'Rest of Europe'],
  'Asia Pacific': [
    'China',
    'India',
    'Vietnam',
    'Japan',
    'South Korea',
    'ASEAN',
    'Australia',
    'Rest of Asia Pacific',
  ],
  'Latin America': ['Brazil', 'Argentina', 'Mexico', 'Rest of Latin America'],
  'Middle East': ['GCC', 'Rest of Middle East'],
  Africa: ['North Africa', 'Central Africa', 'South Africa'],
}

/** Optional display-friendly labels (filter values stay as data keys). */
export const GEO_DISPLAY_LABEL: Record<string, string> = {
  GCC: 'GCC Countries',
}

export function getGeographyDisplayLabel(geo: string): string {
  return GEO_DISPLAY_LABEL[geo] ?? geo
}

function regionOrderIndex(name: string): number {
  const i = (CANONICAL_REGION_ORDER as readonly string[]).indexOf(name)
  return i === -1 ? 1000 : i
}

function childOrderForRegion(region: string, child: string): number {
  const canon = DEFAULT_REGION_TO_COUNTRIES[region]
  if (!canon) return 1000
  const i = canon.indexOf(child)
  return i === -1 ? 1000 : i
}

/**
 * Order regions, children, and all_geographies for the geography picker and filters.
 */
export function orderGeographyDimension(geo: GeographyDimension): GeographyDimension {
  const regions = [...geo.regions].sort(
    (a, b) => regionOrderIndex(a) - regionOrderIndex(b) || a.localeCompare(b)
  )
  const countries: Record<string, string[]> = {}
  for (const r of regions) {
    const list = geo.countries[r]
    if (!list?.length) continue
    countries[r] = [...list].sort(
      (a, b) => childOrderForRegion(r, a) - childOrderForRegion(r, b) || a.localeCompare(b)
    )
  }
  const seen: string[] = []
  const add = (s: string) => {
    if (seen.includes(s)) return
    if (!geo.all_geographies.includes(s)) return
    seen.push(s)
  }
  for (const g of geo.global) add(g)
  for (const r of regions) {
    add(r)
    for (const c of countries[r] || []) add(c)
  }
  for (const g of geo.all_geographies) add(g)
  return {
    global: geo.global,
    regions,
    countries,
    all_geographies: seen,
  }
}

/** Used where code lists “main” regions (charts, heuristics). */
export const MAIN_REGIONS_FOR_CHARTS = [
  'North America',
  'Europe',
  'Asia Pacific',
  'Latin America',
  'Middle East',
  'Africa',
] as const
