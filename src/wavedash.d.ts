interface WavedashConfig {
  debug?: boolean;
  [key: string]: unknown;
}

interface WavedashApi {
  init(config?: WavedashConfig): boolean;
  requestFullscreen?(fullscreen: boolean): Promise<boolean> | boolean;
  toggleFullscreen?(): Promise<boolean> | boolean;
  isFullscreen?(): boolean;
}

interface Window {
  Wavedash?: WavedashApi;
  WavedashJS?: WavedashApi;
}
