import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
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
          // Ensure ES2025 Iterator / Promise.withResolvers / getOrInsertComputed exist in older browsers inside pdf.worker
          const assetsDir = path.resolve(distDir, 'assets');
          if (fs.existsSync(assetsDir)) {
            const workerShim =
              'if(typeof globalThis.Iterator==="undefined"){globalThis.Iterator=function(){};globalThis.Iterator.prototype=Object.getPrototypeOf(Object.getPrototypeOf([][Symbol.iterator]()))||{};}' +
              'if(typeof Promise.withResolvers!=="function"){Promise.withResolvers=function(){var a,b;var p=new Promise(function(r,j){a=r;b=j;});return{promise:p,resolve:a,reject:b};};}' +
              'if(typeof Map.prototype.getOrInsertComputed!=="function"){Map.prototype.getOrInsertComputed=function(k,c){if(this.has(k))return this.get(k);var v=c(k);this.set(k,v);return v;};}' +
              'if(typeof WeakMap.prototype.getOrInsertComputed!=="function"){WeakMap.prototype.getOrInsertComputed=function(k,c){if(this.has(k))return this.get(k);var v=c(k);this.set(k,v);return v;};}\n';
            for (const entry of fs.readdirSync(assetsDir)) {
              if (entry.startsWith('pdf.worker.') && (entry.endsWith('.mjs') || entry.endsWith('.js'))) {
                const workerPath = path.join(assetsDir, entry);
                const content = fs.readFileSync(workerPath, 'utf8');
                if (!content.includes('typeof globalThis.Iterator==="undefined"')) {
                  fs.writeFileSync(workerPath, workerShim + content, 'utf8');
                }
              }
            }
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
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
