export class RetryablePromiseCache {
  private readonly entries = new Map<string, { version: string; promise: Promise<unknown> }>();

  get<T>(key: string, load: () => Promise<T>, version = ""): Promise<T> {
    const cached = this.entries.get(key);
    if (cached?.version === version) {
      return cached.promise as Promise<T>;
    }

    const pending = load().catch((error) => {
      if (this.entries.get(key)?.promise === pending) {
        this.entries.delete(key);
      }
      throw error;
    });
    this.entries.set(key, { version, promise: pending });
    return pending;
  }
}