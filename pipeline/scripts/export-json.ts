/**
 * Exports the database to static JSON files for the React app.
 * Usage: npm run export
 * Output: public/data/{periods,colonies-by-power,events}.json
 */
import fs from 'node:fs';
import path from 'node:path';
import { db } from '../db';
import {
  colonialPeriods,
  colonialPowers,
  territories,
  events,
  casualtyEstimates,
  sources,
} from '../db/schema';
import { eq } from 'drizzle-orm';
import type { Period, PowerCount, EventWithEstimates } from '../shared/types';

const OUT_DIR = path.resolve('../public/data');
fs.mkdirSync(OUT_DIR, { recursive: true });

function write(name: string, data: unknown) {
  const file = path.join(OUT_DIR, name);
  fs.writeFileSync(file, JSON.stringify(data));
  const kb = (fs.statSync(file).size / 1024).toFixed(1);
  console.log(`Wrote ${name} (${kb} KB)`);
}

// ---------- periods.json ----------
const periods: Period[] = db
  .select({
    territory: territories.name,
    isoCode: territories.isoCode,
    power: colonialPowers.name,
    startYear: colonialPeriods.startYear,
    endYear: colonialPeriods.endYear,
  })
  .from(colonialPeriods)
  .innerJoin(territories, eq(colonialPeriods.territoryId, territories.id))
  .innerJoin(colonialPowers, eq(colonialPeriods.powerId, colonialPowers.id))
  .orderBy(territories.name, colonialPeriods.startYear)
  .all();

write('periods.json', periods);

// ---------- colonies-by-power.json ----------
// Number of distinct territories ruled by each power, for every year.
const powerNames = [...new Set(periods.map((p) => p.power))].sort();
const minYear = periods.reduce((m, p) => Math.min(m, p.startYear), Infinity);
const maxYear = periods.reduce((m, p) => Math.max(m, p.endYear ?? p.startYear), -Infinity);

const counts: PowerCount[] = [];
if (periods.length > 0) {
  for (let year = minYear; year <= maxYear; year++) {
    for (const power of powerNames) {
      const active = new Set<string>();
      for (const p of periods) {
        if (p.power === power && p.startYear <= year && (p.endYear === null || p.endYear >= year)) {
          active.add(p.isoCode);
        }
      }
      counts.push({ year, power, territories: active.size });
    }
  }
}
write('colonies-by-power.json', counts);

// ---------- events.json ----------
const eventRows = db
  .select({
    id: events.id,
    name: events.name,
    type: events.type,
    territory: territories.name,
    power: colonialPowers.name,
    startYear: events.startYear,
    endYear: events.endYear,
    description: events.description,
  })
  .from(events)
  .leftJoin(territories, eq(events.territoryId, territories.id))
  .leftJoin(colonialPowers, eq(events.powerId, colonialPowers.id))
  .orderBy(events.startYear)
  .all();

const estimateRows = db
  .select({
    eventId: casualtyEstimates.eventId,
    low: casualtyEstimates.low,
    high: casualtyEstimates.high,
    methodNotes: casualtyEstimates.methodNotes,
    author: sources.author,
    title: sources.title,
    url: sources.url,
  })
  .from(casualtyEstimates)
  .innerJoin(sources, eq(casualtyEstimates.sourceId, sources.id))
  .all();

const estimatesByEvent = new Map<number, EventWithEstimates['estimates']>();
for (const e of estimateRows) {
  const list = estimatesByEvent.get(e.eventId) ?? [];
  list.push({
    low: e.low,
    high: e.high,
    methodNotes: e.methodNotes,
    source: { author: e.author, title: e.title, url: e.url },
  });
  estimatesByEvent.set(e.eventId, list);
}

const eventsOut: EventWithEstimates[] = eventRows.map((e) => ({
  ...e,
  estimates: estimatesByEvent.get(e.id) ?? [],
}));

write('events.json', eventsOut);

console.log('Done.');
