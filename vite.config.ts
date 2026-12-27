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
          // Ensure ES2022–ES2026 polyfills exist in older browsers inside pdf.worker
          const assetsDir = path.resolve(distDir, 'assets');
          if (fs.existsSync(assetsDir)) {
            const workerShim =
              '/* __renesa_es_compat__ */\n' +
              'if(typeof globalThis.Iterator==="undefined"){globalThis.Iterator=function(){};try{globalThis.Iterator.prototype=Object.getPrototypeOf(Object.getPrototypeOf([][Symbol.iterator]()))||{};}catch(e){}}' +
              'if(globalThis.Iterator&&globalThis.Iterator.prototype&&typeof globalThis.Iterator.prototype.join!=="function"){globalThis.Iterator.prototype.join=function(s){return Array.from(this).join(s);};}' +
              'if(typeof Promise.withResolvers!=="function"){Promise.withResolvers=function(){var a,b;var p=new Promise(function(r,j){a=r;b=j;});return{promise:p,resolve:a,reject:b};};}' +
              'if(typeof Promise.try!=="function"){Promise.try=function(f){var a=Array.prototype.slice.call(arguments,1);return new Promise(function(r){r(f.apply(undefined,a));});};}' +
              'if(typeof Map.prototype.getOrInsert!=="function"){Map.prototype.getOrInsert=function(k,v){if(this.has(k))return this.get(k);this.set(k,v);return v;};}' +
              'if(typeof Map.prototype.getOrInsertComputed!=="function"){Map.prototype.getOrInsertComputed=function(k,c){if(this.has(k))return this.get(k);var v=c(k);this.set(k,v);return v;};}' +
              'if(typeof WeakMap.prototype.getOrInsert!=="function"){WeakMap.prototype.getOrInsert=function(k,v){if(this.has(k))return this.get(k);this.set(k,v);return v;};}' +
              'if(typeof WeakMap.prototype.getOrInsertComputed!=="function"){WeakMap.prototype.getOrInsertComputed=function(k,c){if(this.has(k))return this.get(k);var v=c(k);this.set(k,v);return v;};}' +
              'if(typeof Array.prototype.findLast!=="function"){Array.prototype.findLast=function(c,t){for(var i=this.length-1;i>=0;i--){if(c.call(t,this[i],i,this))return this[i];}return undefined;};}' +
              'if(typeof Array.prototype.toSpliced!=="function"){Array.prototype.toSpliced=function(){var x=this.slice();Array.prototype.splice.apply(x,arguments);return x;};}' +
              'if(typeof Array.prototype.at!=="function"){Array.prototype.at=function(n){n=Math.trunc(n)||0;if(n<0)n+=this.length;if(n<0||n>=this.length)return undefined;return this[n];};}' +
              'if(typeof Set.prototype.intersection!=="function"){Set.prototype.intersection=function(o){var s=new Set();this.forEach(function(v){if(o&&typeof o.has==="function"&&o.has(v))s.add(v);});return s;};}' +
              'if(typeof Object.hasOwn!=="function"){Object.hasOwn=function(o,p){return Object.prototype.hasOwnProperty.call(o,p);};}' +
              'if(typeof Math.sumPrecise!=="function"){Math.sumPrecise=function(it){var s=0;for(var v of it)s+=Number(v);return s;};}' +
              'if(typeof Uint8Array.fromBase64!=="function"){Uint8Array.fromBase64=function(str){var b=atob(str),u=new Uint8Array(b.length);for(var i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u;};}' +
              'if(typeof Uint8Array.prototype.toBase64!=="function"){Uint8Array.prototype.toBase64=function(){var b="";for(var i=0;i<this.length;i++)b+=String.fromCharCode(this[i]);return btoa(b);};}' +
              'if(typeof Uint8Array.prototype.toHex!=="function"){Uint8Array.prototype.toHex=function(){var h="";for(var i=0;i<this.length;i++)h+=this[i].toString(16).padStart(2,"0");return h;};}\n';
            for (const entry of fs.readdirSync(assetsDir)) {
              if (entry.startsWith('pdf.worker.') && (entry.endsWith('.mjs') || entry.endsWith('.js'))) {
                const workerPath = path.join(assetsDir, entry);
                const content = fs.readFileSync(workerPath, 'utf8');
                if (!content.includes('__renesa_es_compat__')) {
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
