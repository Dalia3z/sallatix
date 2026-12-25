/**
 * City names for COD.
 *
 * Their API takes city_name as free text and has 580 Moroccan cities with
 * unnormalised spellings ("Adiss", "CASABLANCA", "aguelmouss"). We send the
 * spelling they hold when we can find it, and the buyer's own text when we
 * cannot: an order must never fail because of a name we could not match.
 */

import { listCities } from "./client";

type City = { id: string; name: string };

const TTL_MS = 6 * 60 * 60 * 1000;
let cache: { at: number; cities: City[] } | null = null;

function normalise(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export async function cityTable(): Promise<City[]> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.cities;
  const cities = await listCities();
  cache = { at: Date.now(), cities };
  return cities;
}

export type CityMatch = { sent: string; matched: boolean; candidate?: string };

/**
 * Resolve a buyer's city against their table. Never throws: a failure to read
 * the table means we send what the buyer typed.
 */
export async function canonicalCity(input: string): Promise<CityMatch> {
  const typed = input.trim();
  if (!typed) return { sent: typed, matched: false };
  try {
    const cities = await cityTable();
    const target = normalise(typed);
    const exact = cities.find((city) => normalise(city.name) === target);
    if (exact) return { sent: exact.name, matched: true };
    return { sent: typed, matched: false };
  } catch {
    return { sent: typed, matched: false };
  }
}
