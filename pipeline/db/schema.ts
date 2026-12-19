import { sqliteTable, integer, text, index, uniqueIndex } from 'drizzle-orm/sqlite-core';

// Every figure on the site should point back to a source.
export const sources = sqliteTable('sources', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  author: text('author').notNull(),
  title: text('title').notNull(),
  year: integer('year'),
  url: text('url'),
});

export const colonialPowers = sqliteTable('colonial_powers', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull().unique(),
});

// Territories are defined as today's independent states (same convention as COLDAT).
export const territories = sqliteTable(
  'territories',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    name: text('name').notNull(),
    isoCode: text('iso_code').notNull(),
    region: text('region'),
  },
  (t) => ({ isoIdx: uniqueIndex('territories_iso_idx').on(t.isoCode) }),
);

// Many-to-many link between powers and territories.
// A territory can have several periods (different powers, or interrupted rule).
export const colonialPeriods = sqliteTable(
  'colonial_periods',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    powerId: integer('power_id').notNull().references(() => colonialPowers.id),
    territoryId: integer('territory_id').notNull().references(() => territories.id),
    startYear: integer('start_year').notNull(),
    endYear: integer('end_year'), // null = still ongoing or unknown
    sourceId: integer('source_id').references(() => sources.id),
  },
  (t) => ({
    powerIdx: index('periods_power_idx').on(t.powerId),
    territoryIdx: index('periods_territory_idx').on(t.territoryId),
  }),
);

// Documented events (war, famine, forced labor, massacre, slave trade...).
export const events = sqliteTable('events', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  type: text('type', {
    enum: ['war', 'famine', 'forced_labor', 'massacre', 'slave_trade', 'epidemic', 'other'],
  }).notNull(),
  territoryId: integer('territory_id').references(() => territories.id),
  powerId: integer('power_id').references(() => colonialPowers.id),
  startYear: integer('start_year'),
  endYear: integer('end_year'),
  description: text('description'),
});

// Several estimates per event, each with its source, so disagreement between
// historians stays visible instead of being collapsed into one number.
export const casualtyEstimates = sqliteTable('casualty_estimates', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  eventId: integer('event_id').notNull().references(() => events.id),
  low: integer('low'),
  high: integer('high'),
  sourceId: integer('source_id').notNull().references(() => sources.id),
  methodNotes: text('method_notes'),
});
