/** Settings are local to this plugin installation; schema entities live in the graph. */
export class SettingsStore {
  constructor(sdk) { this.sdk = sdk; this.graphs = structuredClone(sdk.settings?.lecturerGraphs ?? {}); }
  get(token) { return this.graphs[token]; }
  async set(token, state) {
    const next = { ...this.graphs, [token]:structuredClone(state) };
    await this.sdk.updateSettings({ lecturerGraphs: next });
    this.graphs = next;
  }
}
