// Browser storage, with the same shape as the phone version.
// expo-sqlite can run on the web, but it needs WebAssembly and special server
// headers. localStorage does the same job for a few small settings.

export const kvStore = {
  getItemSync(key: string): string | null {
    try {
      return window.localStorage.getItem(key);
    } catch {
      // Some browsers block storage in private mode. The game still works.
      return null;
    }
  },
  async setItem(key: string, value: string): Promise<void> {
    window.localStorage.setItem(key, value);
  },
};
