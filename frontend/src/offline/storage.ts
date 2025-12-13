import Dexie, { liveQuery, type Table, type TransactionMode } from 'dexie';
import type { AreaRecord, BedRecord, CellLogRecord, CropRecord, CropTargetRecord, GardenRecord, OutboxItem, PlacementRecord, TableName, TableRecord } from './schema';

class OfflineDb extends Dexie {
  gardens!: Table<GardenRecord, string>;
  areas!: Table<AreaRecord, string>;
  beds!: Table<BedRecord, string>;
  crops!: Table<CropRecord, string>;
  placements!: Table<PlacementRecord, string>;
  cropTargets!: Table<CropTargetRecord, string>;
  cellLogs!: Table<CellLogRecord, string>;
  outbox!: Table<OutboxItem, string>;

  constructor() {
    super('sfg-offline');
    this.version(2).stores({
      gardens: 'id, updatedAt, ownerId',
      areas: 'id, gardenId, updatedAt',
      beds: 'id, gardenId, areaId, updatedAt',
      crops: 'id, slug, updatedAt',
      placements: 'id, bedId, gardenId, areaId, updatedAt, [bedId+squareRow+squareCol]',
      cropTargets: 'id, gardenId, areaId, bedId, cropId, updatedAt',
      cellLogs: 'id, gardenId, bedId, [bedId+squareRow+squareCol], type, createdAt',
      outbox: 'id, status, entityType, opType, createdAt, retryCount',
    });
  }
}

export const db = new OfflineDb();

const tableFor = (table: TableName) => db.table(table) as Table<TableRecord<TableName>, string>;

export const storage = {
  async upsert<T extends TableName>(table: T, record: TableRecord<T>) {
    await tableFor(table).put(record as TableRecord<TableName>);
    return record;
  },

  async bulkUpsert<T extends TableName>(table: T, records: TableRecord<T>[]) {
    if (!records || records.length === 0) return;
    await tableFor(table).bulkPut(records as TableRecord<TableName>[]);
  },

  async get<T extends TableName>(table: T, id: string) {
    return (await tableFor(table).get(id)) as TableRecord<T> | undefined;
  },

  async query<T extends TableName>(table: T, predicate?: (record: TableRecord<T>) => boolean) {
    const coll = tableFor(table);
    if (!predicate) return (await coll.toArray()) as TableRecord<T>[];
    return (await coll.filter(predicate as any).toArray()) as TableRecord<T>[];
  },

  async remove<T extends TableName>(table: T, id: string) {
    await tableFor(table).delete(id);
  },

  async transaction<T>(fn: () => Promise<T>) {
    return thisTx('rw', db.tables, fn);
  },
};

const thisTx = async <T>(mode: TransactionMode, tables: Table<any, any>[], fn: () => Promise<T>) =>
  db.transaction(mode, tables, fn);

export { liveQuery };
