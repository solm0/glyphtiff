/// <reference types="astro/client" />

interface ImportMetaEnv {
  readonly MARKDOWN_SOURCE_PATH?: string;
  readonly IMAGE_SOURCE_PATH?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
