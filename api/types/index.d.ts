export interface WidgetOptions {
  container: HTMLElement;
  contract: unknown;
  bootstrap?: unknown;
  runtime: { integrations: { googleMaps: { apiKey: string } } };
}

export declare function Widget(options: WidgetOptions): void;
