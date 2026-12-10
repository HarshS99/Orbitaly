import fs from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

type StoredDocument = Record<string, unknown> & {
  _id: string;
  createdAt: string;
  updatedAt: string;
};

type Filter = Record<string, unknown>;
type Update = Record<string, unknown>;
type Projection = string | Record<string, number>;
interface JsonDocumentStore {
  saveDocument(document: StoredDocument): Promise<unknown>;
}

export type JsonDocument<T> = T & {
  _id: string;
  save(): Promise<JsonDocument<T>>;
};

export interface JsonModel<T> {
  find(filter?: Filter): JsonQuery<Array<JsonDocument<T>>>;
  findOne(filter: Filter): JsonQuery<JsonDocument<T> | null>;
  findById(id: string): JsonQuery<JsonDocument<T> | null>;
  findByIdAndUpdate(
    id: string,
    update: Update,
    options?: { new?: boolean; upsert?: boolean }
  ): JsonQuery<JsonDocument<T> | null>;
  findByIdAndDelete(id: string): JsonQuery<JsonDocument<T> | null>;
  findOneAndUpdate(
    filter: Filter,
    update: Update,
    options?: { new?: boolean; upsert?: boolean }
  ): JsonQuery<JsonDocument<T> | null>;
  findOneAndDelete(filter: Filter): JsonQuery<JsonDocument<T> | null>;
  create(data: Partial<T>): Promise<JsonDocument<T>>;
  insertMany(data: Array<Partial<T>>): Promise<Array<JsonDocument<T>>>;
  exists(filter: Filter): Promise<{ _id: string } | null>;
  countDocuments(filter?: Filter): Promise<number>;
  deleteMany(filter: Filter): Promise<{ deletedCount: number }>;
  deleteOne(filter: Filter): Promise<{ deletedCount: number }>;
  updateMany(filter: Filter, update: Update): Promise<{ modifiedCount: number }>;
  updateOne(filter: Filter, update: Update): Promise<{ modifiedCount: number }>;
  aggregate(pipeline: Array<Record<string, unknown>>): Promise<Array<Record<string, unknown>>>;
}

const dataDirectory =
  process.env.ORBITLY_DATA_DIR
    ? path.resolve(process.env.ORBITLY_DATA_DIR)
    : process.env.VERCEL === "1"
    ? path.join("/tmp", "orbitly-data")
    : path.resolve(process.cwd(), ".data");

const stores = new Map<string, StoredDocument[]>();
const storePromises = new Map<string, Promise<StoredDocument[]>>();

async function readStore(name: string): Promise<StoredDocument[]> {
  if (stores.has(name)) return stores.get(name)!;
  if (!storePromises.has(name)) {
    storePromises.set(
      name,
      fs
        .mkdir(dataDirectory, { recursive: true })
        .then(() => fs.readFile(path.join(dataDirectory, `${name}.json`), "utf8"))
        .then((raw) => JSON.parse(raw) as StoredDocument[])
        .catch((error: NodeJS.ErrnoException) => {
          if (error.code === "ENOENT") return [];
          throw error;
        })
        .then((documents) => {
          stores.set(name, documents);
          return documents;
        })
        .finally(() => storePromises.delete(name))
    );
  }
  return storePromises.get(name)!;
}

let writeQueue = Promise.resolve();

async function writeStore(name: string, documents: StoredDocument[]): Promise<void> {
  writeQueue = writeQueue.then(async () => {
    await fs.mkdir(dataDirectory, { recursive: true });
    const file = path.join(dataDirectory, `${name}.json`);
    const temporaryFile = `${file}.tmp`;
    await fs.writeFile(temporaryFile, JSON.stringify(documents, null, 2));
    await fs.rename(temporaryFile, file);
  });
  return writeQueue;
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function getPath(document: Record<string, unknown>, field: string): unknown {
  return field.split(".").reduce<unknown>((value, segment) => {
    if (!value || typeof value !== "object") return undefined;
    return (value as Record<string, unknown>)[segment];
  }, document);
}

function setPath(document: Record<string, unknown>, field: string, value: unknown): void {
  const segments = field.split(".");
  const finalSegment = segments.pop()!;
  const target = segments.reduce<Record<string, unknown>>((current, segment) => {
    if (!current[segment] || typeof current[segment] !== "object") {
      current[segment] = {};
    }
    return current[segment] as Record<string, unknown>;
  }, document);
  target[finalSegment] = value;
}

function matchesValue(actual: unknown, expected: unknown): boolean {
  if (expected && typeof expected === "object" && !Array.isArray(expected)) {
    const operator = expected as Record<string, unknown>;
    if ("$in" in operator) {
      return (operator.$in as unknown[]).some((value) => matchesValue(actual, value));
    }
    if ("$nin" in operator) {
      return !(operator.$nin as unknown[]).some((value) => matchesValue(actual, value));
    }
    if ("$ne" in operator && actual === operator.$ne) return false;
    if ("$gte" in operator && (actual as number) < (operator.$gte as number)) return false;
    if ("$lte" in operator && (actual as number) > (operator.$lte as number)) return false;
    if ("$gt" in operator && (actual as number) <= (operator.$gt as number)) return false;
    if ("$lt" in operator && (actual as number) >= (operator.$lt as number)) return false;
    if ("$exists" in operator && (actual !== undefined) !== Boolean(operator.$exists)) return false;
    if ("$regex" in operator) {
      const regex =
        operator.$regex instanceof RegExp
          ? operator.$regex
          : new RegExp(String(operator.$regex), String(operator.$options || ""));
      return regex.test(String(actual ?? ""));
    }
    return true;
  }
  if (expected instanceof RegExp) return expected.test(String(actual ?? ""));
  return actual === expected;
}

function matches(document: StoredDocument, filter: Filter): boolean {
  return Object.entries(filter).every(([field, expected]) => {
    if (field === "$or") {
      return (expected as Filter[]).some((item) => matches(document, item));
    }
    if (field === "$and") {
      return (expected as Filter[]).every((item) => matches(document, item));
    }
    return matchesValue(getPath(document, field), expected);
  });
}

function applyUpdate(document: StoredDocument, update: Update): StoredDocument {
  const next = clone(document);
  const source = "$set" in update ? (update.$set as Update) : update;
  for (const [field, value] of Object.entries(source)) {
    setPath(next, field, clone(value));
  }
  if (update.$inc) {
    for (const [field, amount] of Object.entries(update.$inc as Record<string, number>)) {
      setPath(next, field, (Number(getPath(next, field)) || 0) + amount);
    }
  }
  if (update.$push) {
    for (const [field, value] of Object.entries(update.$push as Update)) {
      const current = getPath(next, field);
      setPath(next, field, [...(Array.isArray(current) ? current : []), clone(value)]);
    }
  }
  if (update.$unset) {
    for (const field of Object.keys(update.$unset as Update)) {
      setPath(next, field, undefined);
    }
  }
  next.updatedAt = new Date().toISOString();
  return next;
}

function project(document: StoredDocument, projection?: Projection): StoredDocument {
  if (!projection) return clone(document);
  const rawFields: string[] | Record<string, number> =
    typeof projection === "string" ? projection.split(/\s+/).filter(Boolean) : projection;
  const fieldNames = Array.isArray(rawFields) ? rawFields : Object.keys(rawFields);
  if (fieldNames.some((field) => field.startsWith("+"))) {
    return clone(document);
  }
  const excluded = Array.isArray(rawFields)
    ? rawFields.filter((field) => field.startsWith("-")).map((field) => field.slice(1))
    : Object.entries(rawFields).filter(([, included]) => included === 0).map(([field]) => field);
  const included = Array.isArray(rawFields)
    ? rawFields.filter((field) => !field.startsWith("-"))
    : Object.entries(rawFields).filter(([, value]) => value === 1).map(([field]) => field);
  const result = clone(document);
  if (excluded.length) {
    for (const field of excluded) setPath(result, field, undefined);
  } else if (included.length && !included.includes("_id")) {
    const selected: Record<string, unknown> = { _id: result._id };
    for (const field of included) setPath(selected, field, getPath(result, field));
    return selected as StoredDocument;
  }
  return result;
}

class JsonQuery<T> implements PromiseLike<T> {
  private projection?: Projection;
  private sortFields: Record<string, 1 | -1> = {};
  private limitCount?: number;

  constructor(
    private readonly operation: () => Promise<T>,
    private readonly model: JsonDocumentStore
  ) {}

  select(projection: Projection): this {
    this.projection = projection;
    return this;
  }

  sort(fields: Record<string, 1 | -1>): this {
    this.sortFields = fields;
    return this;
  }

  limit(count: number): this {
    this.limitCount = count;
    return this;
  }

  lean(): this {
    return this;
  }

  then<TResult1 = T, TResult2 = never>(
    onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null
  ): Promise<TResult1 | TResult2> {
    return this.execute().then(onfulfilled, onrejected);
  }

  private async execute(): Promise<T> {
    const value = await this.operation();
    const apply = (item: StoredDocument) => {
      const projected = project(item, this.projection);
      return this.attachSave(projected);
    };
    if (Array.isArray(value)) {
      const sorted = [...value].sort((left, right) => {
        for (const [field, direction] of Object.entries(this.sortFields)) {
          const a = getPath(left, field) as string | number | Date;
          const b = getPath(right, field) as string | number | Date;
          if (a === b) continue;
          return (a < b ? -1 : 1) * direction;
        }
        return 0;
      });
      const limited = this.limitCount ? sorted.slice(0, this.limitCount) : sorted;
      return limited.map(apply) as T;
    }
    return value ? (apply(value as unknown as StoredDocument) as T) : value;
  }

  private attachSave(document: StoredDocument): JsonDocument<unknown> {
    return Object.assign(document, {
      save: async () => {
        return (await this.model.saveDocument(document)) as JsonDocument<unknown>;
      },
    }) as JsonDocument<unknown>;
  }
}

class JsonModelAdapter<T> implements JsonModel<T> {
  constructor(
    private readonly name: string,
    private readonly defaults: Partial<T> = {}
  ) {}

  find(filter: Filter = {}): JsonQuery<Array<JsonDocument<T>>> {
    return this.query(async () => {
      const documents = await readStore(this.name);
      return documents.filter((document) => matches(document, filter)) as unknown as Array<
        JsonDocument<T>
      >;
    });
  }

  findOne(filter: Filter): JsonQuery<JsonDocument<T> | null> {
    return this.query(async () => {
      const document = (await readStore(this.name)).find((item) => matches(item, filter));
      return document ? (clone(document) as unknown as JsonDocument<T>) : null;
    });
  }

  findById(id: string): JsonQuery<JsonDocument<T> | null> {
    return this.findOne({ _id: id });
  }

  findByIdAndUpdate(
    id: string,
    update: Update,
    options: { new?: boolean; upsert?: boolean } = {}
  ): JsonQuery<JsonDocument<T> | null> {
    return this.findOneAndUpdate({ _id: id }, update, options);
  }

  findByIdAndDelete(id: string): JsonQuery<JsonDocument<T> | null> {
    return this.findOneAndDelete({ _id: id });
  }

  findOneAndUpdate(
    filter: Filter,
    update: Update,
    options: { new?: boolean; upsert?: boolean } = {}
  ): JsonQuery<JsonDocument<T> | null> {
    return this.query(async () => {
      const documents = await readStore(this.name);
      const index = documents.findIndex((document) => matches(document, filter));
      if (index === -1 && !options.upsert) return null;
      const document =
        index === -1
          ? this.prepare({ ...filter, ...((update.$setOnInsert as Update) || {}) } as Partial<T>)
          : applyUpdate(documents[index], update);
      if (index === -1) documents.push(document);
      else documents[index] = document;
      await writeStore(this.name, documents);
      return options.new === false
        ? (clone(documents[index]) as unknown as JsonDocument<T>)
        : (clone(document) as unknown as JsonDocument<T>);
    });
  }

  findOneAndDelete(filter: Filter): JsonQuery<JsonDocument<T> | null> {
    return this.query(async () => {
      const documents = await readStore(this.name);
      const index = documents.findIndex((document) => matches(document, filter));
      if (index === -1) return null;
      const [deleted] = documents.splice(index, 1);
      await writeStore(this.name, documents);
      return clone(deleted) as unknown as JsonDocument<T>;
    });
  }

  async create(data: Partial<T>): Promise<JsonDocument<T>> {
    const documents = await readStore(this.name);
    const document = this.prepare(data);
    documents.push(document);
    await writeStore(this.name, documents);
    return this.attachSave(document);
  }

  async insertMany(data: Array<Partial<T>>): Promise<Array<JsonDocument<T>>> {
    const documents = await readStore(this.name);
    const inserted = data.map((item) => this.prepare(item));
    documents.push(...inserted);
    await writeStore(this.name, documents);
    return clone(inserted) as unknown as Array<JsonDocument<T>>;
  }

  async exists(filter: Filter): Promise<{ _id: string } | null> {
    const document = (await readStore(this.name)).find((item) => matches(item, filter));
    return document ? { _id: document._id } : null;
  }

  async countDocuments(filter: Filter = {}): Promise<number> {
    return (await readStore(this.name)).filter((document) => matches(document, filter)).length;
  }

  async deleteMany(filter: Filter): Promise<{ deletedCount: number }> {
    const documents = await readStore(this.name);
    const kept = documents.filter((document) => !matches(document, filter));
    const deletedCount = documents.length - kept.length;
    if (deletedCount) {
      stores.set(this.name, kept);
      await writeStore(this.name, kept);
    }
    return { deletedCount };
  }

  async deleteOne(filter: Filter): Promise<{ deletedCount: number }> {
    const documents = await readStore(this.name);
    const index = documents.findIndex((document) => matches(document, filter));
    if (index === -1) return { deletedCount: 0 };
    documents.splice(index, 1);
    await writeStore(this.name, documents);
    return { deletedCount: 1 };
  }

  async updateMany(filter: Filter, update: Update): Promise<{ modifiedCount: number }> {
    const documents = await readStore(this.name);
    let modifiedCount = 0;
    for (let index = 0; index < documents.length; index += 1) {
      if (!matches(documents[index], filter)) continue;
      documents[index] = applyUpdate(documents[index], update);
      modifiedCount += 1;
    }
    if (modifiedCount) await writeStore(this.name, documents);
    return { modifiedCount };
  }

  async updateOne(filter: Filter, update: Update): Promise<{ modifiedCount: number }> {
    const documents = await readStore(this.name);
    const index = documents.findIndex((document) => matches(document, filter));
    if (index === -1) return { modifiedCount: 0 };
    documents[index] = applyUpdate(documents[index], update);
    await writeStore(this.name, documents);
    return { modifiedCount: 1 };
  }

  async aggregate(pipeline: Array<Record<string, unknown>>): Promise<Array<Record<string, unknown>>> {
    let documents = clone(await readStore(this.name));
    for (const stage of pipeline) {
      if (stage.$match) documents = documents.filter((document) => matches(document, stage.$match as Filter));
      if (stage.$group) {
        const group = stage.$group as Record<string, unknown>;
        const grouped = new Map<string, Record<string, unknown>>();
        for (const document of documents) {
          const key = String(getPath(document, String(group._id).replace(/^$/, "")) ?? "null");
          const current = grouped.get(key) || { _id: getPath(document, String(group._id).replace("$", "")) };
          for (const [field, expression] of Object.entries(group)) {
            if (field === "_id") continue;
            const aggregateExpression = expression as Record<string, unknown>;
            if (aggregateExpression.$sum === 1) {
              current[field] = Number(current[field] || 0) + 1;
            } else if (typeof aggregateExpression.$sum === "string") {
              current[field] =
                Number(current[field] || 0) +
                Number(getPath(document, aggregateExpression.$sum.slice(1)) || 0);
            }
          }
          grouped.set(key, current);
        }
        documents = [...grouped.values()] as StoredDocument[];
      }
      if (stage.$sort) {
        const fields = stage.$sort as Record<string, 1 | -1>;
        documents.sort((left, right) => {
          for (const [field, direction] of Object.entries(fields)) {
            const a = getPath(left, field) as string | number | Date;
            const b = getPath(right, field) as string | number | Date;
            if (a === b) continue;
            return (a < b ? -1 : 1) * direction;
          }
          return 0;
        });
      }
      if (stage.$limit) documents = documents.slice(0, Number(stage.$limit));
    }
    return documents;
  }

  async saveDocument(document: StoredDocument): Promise<JsonDocument<T>> {
    const documents = await readStore(this.name);
    const index = documents.findIndex((item) => item._id === document._id);
    const saved = { ...document, updatedAt: new Date().toISOString() };
    if (index === -1) documents.push(saved);
    else documents[index] = saved;
    await writeStore(this.name, documents);
    return clone(saved) as unknown as JsonDocument<T>;
  }

  private attachSave(document: StoredDocument): JsonDocument<T> {
    const attached = Object.assign(clone(document), {
      save: async () => this.saveDocument(attached as unknown as StoredDocument),
    }) as unknown as JsonDocument<T>;
    return attached;
  }

  private prepare(data: Partial<T>): StoredDocument {
    const now = new Date().toISOString();
    return {
      ...clone(this.defaults),
      ...clone(data),
      _id: randomUUID(),
      createdAt: now,
      updatedAt: now,
    } as StoredDocument;
  }

  private query<R>(operation: () => Promise<R>): JsonQuery<R> {
    return new JsonQuery(operation, this);
  }
}

export function createJsonModel<T>(
  name: string,
  defaults: Partial<T> = {}
): JsonModel<T> {
  return new JsonModelAdapter(name, defaults);
}
