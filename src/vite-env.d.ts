/// <reference types="vite/client" />
interface ImportMetaEnv {
  readonly VITE_DATA_MODE?: "live" | "fixtures";
}
interface ImportMeta {
  readonly env: ImportMetaEnv;
}
