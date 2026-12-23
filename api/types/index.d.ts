export interface WidgetOptions {
  container: HTMLElement;
  contract: unknown;
  bootstrap?: unknown;
  runtime: {
    integrations: {
      /** Public members endpoint, either a root-relative path or an HTTP(S) URL. */
      directoryApi: { url: string };
      googleMaps: { apiKey: string; [option: string]: unknown };
      [integration: string]: unknown;
    };
  };
}

export declare function Widget(options: WidgetOptions): void;
