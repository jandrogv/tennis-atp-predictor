/** Transport repeated string records without serializing every column name on every row. */
export type ColumnRows<T> = { keys: (keyof T)[]; values: string[][] };

export function packRows<T extends Record<string, string>>(rows: T[]): ColumnRows<T> {
  const keys = Object.keys(rows[0] ?? {}) as (keyof T)[];
  return { keys, values: rows.map(row => keys.map(key => row[key])) };
}

export function unpackRows<T>({ keys, values }: ColumnRows<T>): T[] {
  return values.map(row => {
    const record = {} as Record<keyof T, string>;
    keys.forEach((key, index) => { record[key] = row[index]; });
    return record as T;
  });
}
