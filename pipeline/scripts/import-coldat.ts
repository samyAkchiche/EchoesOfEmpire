/**
 * Imports colonial periods from an Our World in Data CSV
 * ("European overseas colonies and their colonizers over time", based on COLDAT).
 *
 * Expected columns: Entity, Code, Year, <one value column with the colonizer name>
 * Usage: npx tsx scripts/import-coldat.ts data/colonizers.csv
 *
 * Consecutive years with the same colonizer are merged into one period.
 * Years labelled "Multiple colonizers" cannot be assigned to a single power,
 * so they are skipped and counted (see the warning at the end).
 */
import fs from 'node:fs';
import { parse } from 'csv-parse/sync';
import { eq } from 'drizzle-orm';
import { db } from '../db';
import { sources, colonialPowers, territories, colonialPeriods } from '../db/schema';

const file = process.argv[2];
if (!file) {
  console.error('Usage: npx tsx scripts/import-coldat.ts <path-to-csv>');
  process.exit(1);
}

const POWERS = ['Belgium', 'United Kingdom', 'France', 'Germany', 'Netherlands', 'Portugal', 'Spain', 'Italy'];

type Row = Record<string, string>;
const rows = parse(fs.readFileSync(file, 'utf8'), {
  columns: true,
  skip_empty_lines: true,
  bom: true,
}) as Row[];

if (rows.length === 0) throw new Error('CSV is empty');

const valueCol = Object.keys(rows[0]).find((c) => !['Entity', 'Code', 'Year'].includes(c));
if (!valueCol) throw new Error('Could not find the value column in the CSV header');

// Group rows by territory
const byEntity = new Map<string, { code: string; years: { year: number; value: string }[] }>();
for (const r of rows) {
  const entry = byEntity.get(r.Entity) ?? { code: r.Code, years: [] };
  entry.years.push({ year: Number(r.Year), value: r[valueCol] });
  byEntity.set(r.Entity, entry);
}

let skippedMultiple = 0;
let periodCount = 0;

db.transaction((tx) => {
  const source = tx
    .insert(sources)
    .values({
      author: 'Bastian Becker (processed by Our World in Data)',
      title: 'Colonial Dates Dataset (COLDAT)',
      year: 2023,
      url: 'https://ourworldindata.org/grapher/european-overseas-colonies-and-their-colonizers',
    })
    .returning()
    .get();

  // Powers
  const powerIds = new Map<string, number>();
  for (const name of POWERS) {
    tx.insert(colonialPowers).values({ name }).onConflictDoNothing().run();
    const p = tx.select().from(colonialPowers).where(eq(colonialPowers.name, name)).get()!;
    powerIds.set(name, p.id);
  }

  for (const [entity, { code, years }] of byEntity) {
    if (!code || POWERS.includes(entity)) continue; // skip aggregates and the powers themselves

    years.sort((a, b) => a.year - b.year);

    let current: { power: string; start: number; end: number } | null = null;
    const periods: { power: string; start: number; end: number }[] = [];

    for (const { year, value } of years) {
      if (value === 'Multiple colonizers') skippedMultiple++;
      const power = POWERS.includes(value) ? value : null;

      if (power && current && current.power === power && year === current.end + 1) {
        current.end = year; // extend the run
      } else {
        if (current) periods.push(current);
        current = power ? { power, start: year, end: year } : null;
      }
    }
    if (current) periods.push(current);
    if (periods.length === 0) continue;

    tx.insert(territories).values({ name: entity, isoCode: code }).onConflictDoNothing().run();
    const territory = tx.select().from(territories).where(eq(territories.isoCode, code)).get()!;

    for (const p of periods) {
      tx.insert(colonialPeriods)
        .values({
          powerId: powerIds.get(p.power)!,
          territoryId: territory.id,
          startYear: p.start,
          endYear: p.end,
          sourceId: source.id,
        })
        .run();
      periodCount++;
    }
  }
});

console.log(`Imported ${periodCount} colonial periods.`);
if (skippedMultiple > 0) {
  console.warn(
    `Warning: ${skippedMultiple} territory-years labelled "Multiple colonizers" were skipped. ` +
      `Use the per-colonizer COLDAT data if you need them.`,
  );
}
