import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

let directory: string;
let createJsonModel: typeof import("@/lib/json-store").createJsonModel;

beforeAll(async () => {
  directory = await fs.mkdtemp(path.join(os.tmpdir(), "orbitly-json-store-"));
  process.env.ORBITLY_DATA_DIR = directory;
  vi.resetModules();
  ({ createJsonModel } = await import("@/lib/json-store"));
});

afterAll(async () => {
  delete process.env.ORBITLY_DATA_DIR;
  await fs.rm(directory, { recursive: true, force: true });
});

describe("JSON store", () => {
  it("creates, updates, queries, and deletes documents", async () => {
    const model = createJsonModel<{ name: string; count: number }>("test", {
      count: 0,
    });

    const created = await model.create({ name: "Orbitly" });
    expect(created.name).toBe("Orbitly");
    expect(created.count).toBe(0);
    created.count = 1;
    await created.save();
    expect((await model.findOne({ _id: created._id }))?.count).toBe(1);

    const found = await model.findOne({ _id: created._id });
    expect(found?.name).toBe("Orbitly");

    found!.count = 2;
    await found!.save();
    const foundById = await model.findById(created._id);
    foundById!.count = 4;
    await foundById!.save();
    expect((await model.findOne({ _id: created._id }))?.count).toBe(4);
    await model.updateOne({ _id: created._id }, { $inc: { count: 3 } });

    expect(await model.countDocuments({ count: 7 })).toBe(1);
    await model.deleteOne({ _id: created._id });
    expect(await model.exists({ _id: created._id })).toBeNull();
  });
});
