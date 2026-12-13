import fs from "node:fs/promises";
import path from "node:path";
import { parseCsv } from "@/lib/data/csv-parser";
import { RetryablePromiseCache } from "@/lib/data/retryable-promise-cache";

export { parseCsv } from "@/lib/data/csv-parser";
export type { CsvRow } from "@/lib/data/csv-parser";

const DATA_DIR = path.join(process.cwd(), "public", "data");
const dataFileCache = new RetryablePromiseCache();

async function readFile<T>(name: string, format: string, parse: (text: string) => T): Promise<T> {
  const file = path.join(DATA_DIR, name);
  const stat = await fs.stat(file, { bigint: true });
  const version = [stat.ino, stat.size, stat.mtimeNs, stat.ctimeNs].join(":");
  return dataFileCache.get(`${format}:${name}`, async () => parse(await fs.readFile(file, "utf-8")), version);
}

export function readCsv<T>(fileName: string): Promise<T[]> {
  return readFile(fileName, "csv", text => parseCsv(text) as T[]);
}

export function readJson<T>(fileName: string): Promise<T> {
  return readFile(fileName, "json", text => JSON.parse(text) as T);
}
