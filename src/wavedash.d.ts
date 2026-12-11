interface WavedashConfig {
  debug?: boolean;
  [key: string]: unknown;
}

interface WavedashApi {
  init(config?: WavedashConfig): boolean;
}

interface Window {
  Wavedash?: WavedashApi;
}
