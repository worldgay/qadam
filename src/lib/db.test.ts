import "fake-indexeddb/auto";
import { expect, it } from "vitest";
import { dbDel, dbGet, dbKeys, dbSet } from "./db";

it("saves, reads and deletes values", async () => {
  await dbSet("kv", "state", { childName: "Айдар" });
  expect(await dbGet("kv", "state")).toEqual({ childName: "Айдар" });
  await dbSet("audio", "step1", "blob");
  expect(await dbKeys("audio")).toEqual(["step1"]);
  await dbDel("audio", "step1");
  expect(await dbGet("audio", "step1")).toBeUndefined();
});
