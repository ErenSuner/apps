import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

// Görünen ad yalnızca uygulama.json içinde durur; başlık, manifest ve açılış ekranı oradan alır.
const uygulama = JSON.parse(readFileSync(new URL('./uygulama.json', import.meta.url), 'utf8'));

function kimlik(claude: boolean): Plugin {
  let cikti = 'dist';
  return {
    name: 'kimlik',
    configResolved(c) {
      cikti = resolve(c.root, c.build.outDir);
    },
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        const pwa = claude
          ? ''
          : '<link rel="manifest" href="./manifest.webmanifest" />\n    <link rel="icon" href="./simge.svg" type="image/svg+xml" />\n    <link rel="apple-touch-icon" href="./simge-192.png" />';
        let s = html
          .replaceAll('%AD%', uygulama.ad)
          .replaceAll('%ACIKLAMA%', uygulama.aciklama)
          .replaceAll('%ACIK%', uygulama.zeminAcik)
          .replaceAll('%KOYU%', uygulama.zeminKoyu)
          .replace('<!--pwa-->', pwa);
        // Claude sayfası kum havuzunda çalışır: modül/crossorigin yerine düz script gerekir.
        if (claude) s = s.replace(/<script type="module" crossorigin/g, '<script defer').replace(/ crossorigin/g, '');
        return s;
      },
    },
    closeBundle() {
      if (claude) return;
      const manifest = {
        name: uygulama.ad,
        short_name: uygulama.kisaAd,
        description: uygulama.aciklama,
        lang: 'tr',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait',
        // Açılış ekranı tek renk olabiliyor; koyu olan iki görünümde de göze batmıyor.
        background_color: uygulama.zeminKoyu,
        // theme_color bilerek yok: Android onu alt gezinme şeridine boyar. Olmayınca şerit telefonun kendi renginde kalır.
        icons: [
          { src: './simge-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: './simge-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: './simge-maske-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      };
      writeFileSync(resolve(cikti, 'manifest.webmanifest'), JSON.stringify(manifest, null, 2));
    },
  };
}

export default defineConfig(({ mode }) => {
  const claude = mode === 'claude';
  return {
    base: './',
    plugins: [react(), kimlik(claude)],
    define: { __CLAUDE__: JSON.stringify(claude) },
    build: {
      outDir: claude ? 'dist-claude' : 'dist',
      // Claude sayfasında yazı tipi yalnızca data: olarak yüklenir.
      assetsInlineLimit: claude ? 200_000 : 0,
      modulePreload: false,
      rollupOptions: claude ? { output: { format: 'iife' as const } } : {},
    },
  };
});
