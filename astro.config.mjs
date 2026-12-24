// @ts-check
import { defineConfig, fontProviders } from 'astro/config';

// https://astro.build/config
export default defineConfig({
  site: 'https://systemshacks.com',
  // fetched from Google at build time and served from this site, so no render-blocking request to Google.
  // normal style only: the site uses no italics
  fonts: [
    { provider: fontProviders.google(), name: 'DynaPuff', cssVariable: '--font-heading', weights: [500, 600, 700], subsets: ['latin'], styles: ['normal'] },
    { provider: fontProviders.google(), name: 'Nunito', cssVariable: '--font-body', weights: [400, 600, 700], subsets: ['latin'], styles: ['normal'] },
    { provider: fontProviders.google(), name: 'DM Sans', cssVariable: '--font-ssss', weights: [600], subsets: ['latin'], styles: ['normal'] },
  ],
});
