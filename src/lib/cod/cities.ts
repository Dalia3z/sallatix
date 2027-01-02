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
 * The buyer's city as COD spells it.
 *
 * Buyers often type a district with the town ("Rabat-Takkadoum", "Casa, Sidi
 * Maarouf"). Their table holds towns, so matching the whole string misses and
 * the buyer's free text would be sent instead. Before that fallback, the leading
 * part of a compound name is tried on its own, and only when it is exactly a
 * town COD knows: the district is dropped, never replaced by a different town.
 * A name with no separator is never split, so "Sidi Yahia du Gharb" stays as
 * typed instead of becoming the unrelated "Sidi Yahya Zaer".
 */
const COMPOUND = /[-\u2013\u2014,\/()|]/;

function cityCandidates(typed: string): string[] {
  const whole = normalise(typed);
  const candidates = [whole];
  if (!COMPOUND.test(typed)) return candidates;
  const head = normalise(typed.split(COMPOUND)[0] ?? "");
  if (head && head !== whole) candidates.push(head);
  return candidates;
}

export async function canonicalCity(input: string): Promise<CityMatch> {
  const typed = input.trim();
  if (!typed) return { sent: typed, matched: false };
  try {
    const cities = await cityTable();
    const byName = new Map(cities.map((city) => [normalise(city.name), city.name] as const));
    for (const candidate of cityCandidates(typed)) {
      const name = byName.get(candidate);
      if (name) return { sent: name, matched: true, candidate: name };
    }
    return { sent: typed, matched: false };
  } catch {
    return { sent: typed, matched: false };
  }
}
