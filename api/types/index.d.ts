export interface WidgetOptions {
  container: HTMLElement;
  contract: unknown;
  bootstrap?: unknown;
  runtime: unknown;
}

export declare function Widget(options: WidgetOptions): void;
