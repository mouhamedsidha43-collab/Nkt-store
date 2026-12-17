import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import {Features, transform as lightningTransform} from 'lightningcss';
import path from 'path';
import {defineConfig} from 'vite';

const LEGACY_CSS_TARGETS = {
  chrome: 85 << 16,
  safari: 14 << 16,
  android: 85 << 16,
  ios_saf: 14 << 16,
};

function restoreOnlyLightColorScheme(cssOrHtml: string): string {
  return cssOrHtml
    .replace(/color-scheme:\s*light only/gi, 'color-scheme:only light')
    .replace(/--lightningcss-light:[^;{}]+;?/g, '')
    .replace(/--lightningcss-dark:[^;{}]+;?/g, '');
}

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Downlevel modern oklch/oklab CSS colors to standard hex/rgb while
      // preserving exact `color-scheme: only light` syntax so Chrome Auto Dark stays opted out.
      {
        name: 'legacy-css-color-compat',
        apply: 'build',
        enforce: 'post',
        transformIndexHtml: {
          order: 'post',
          handler(html) {
            return restoreOnlyLightColorScheme(html);
          },
        },
        generateBundle(_options, bundle) {
          for (const [fileName, asset] of Object.entries(bundle)) {
            if (asset.type !== 'asset') continue;
            if (fileName.endsWith('.html')) {
              const rawHtml =
                typeof asset.source === 'string'
                  ? asset.source
                  : Buffer.from(asset.source).toString('utf8');
              asset.source = restoreOnlyLightColorScheme(rawHtml);
              continue;
            }
            if (!fileName.endsWith('.css')) continue;
            const rawCss =
              typeof asset.source === 'string'
                ? asset.source
                : Buffer.from(asset.source).toString('utf8');
            const transformed = lightningTransform({
              filename: fileName,
              code: Buffer.from(rawCss, 'utf8'),
              minify: true,
              targets: LEGACY_CSS_TARGETS,
              exclude: Features.LightDark,
            });
            asset.source = restoreOnlyLightColorScheme(
              Buffer.from(transformed.code).toString('utf8')
            );
          }
        },
      },
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    build: {
      cssTarget: 'chrome85',
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              {
                name: 'vendor-react',
                test: /node_modules[\\/](react|react-dom)[\\/]/,
              },
              {
                name: 'vendor-icons',
                test: /node_modules[\\/]lucide-react[\\/]/,
              },
            ],
          },
        },
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
