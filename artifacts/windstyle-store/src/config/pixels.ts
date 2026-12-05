/**
 * Single Pixel Configuration File
 *
 * Priority order:
 * 1. Environment variable: VITE_TIKTOK_PIXEL_ID (or TIKTOK_PIXEL_ID) / VITE_META_PIXEL_ID (or META_PIXEL_ID)
 * 2. Fallback constant below (paste your Pixel ID inside the quotes if you don't use env vars)
 *
 * If left empty (''), the corresponding pixel stays completely inactive.
 */

const FALLBACK_TIKTOK_PIXEL_ID = '';
const FALLBACK_META_PIXEL_ID = '';

const envTikTokId =
  typeof __ENV_TIKTOK_PIXEL_ID__ !== 'undefined'
    ? __ENV_TIKTOK_PIXEL_ID__
    : import.meta.env.VITE_TIKTOK_PIXEL_ID ?? '';

const envMetaId =
  typeof __ENV_META_PIXEL_ID__ !== 'undefined'
    ? __ENV_META_PIXEL_ID__
    : import.meta.env.VITE_META_PIXEL_ID ?? '';

export const PIXEL_CONFIG = {
  tiktokPixelId: (envTikTokId || FALLBACK_TIKTOK_PIXEL_ID).trim(),
  metaPixelId: (envMetaId || FALLBACK_META_PIXEL_ID).trim(),
} as const;
