/// <reference types="vite/client" />

declare module "qrcode" {
  export function toDataURL(url: string, options: { width: number; margin: number }): Promise<string>;
}
