/**
 * Shared ES2022–ES2026 compatibility shim for older browsers (e.g., Chrome 109 on Windows 7,
 * older Safari / Android WebView) required by pdfjs-dist v6+ on both main thread and Web Worker.
 */
export const ES_COMPAT_SHIM = `(function(){
  var g = typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : window);
  if (typeof g.Iterator === 'undefined') {
    function IteratorShim() {}
    try {
      IteratorShim.prototype = Object.getPrototypeOf(Object.getPrototypeOf([][Symbol.iterator]())) || {};
    } catch (e) {}
    g.Iterator = IteratorShim;
  }
  if (g.Iterator && g.Iterator.prototype && typeof g.Iterator.prototype.join !== 'function') {
    g.Iterator.prototype.join = function(sep) {
      return Array.from(this).join(sep);
    };
  }
  if (typeof Promise.withResolvers !== 'function') {
    Promise.withResolvers = function() {
      var resolve, reject;
      var promise = new Promise(function(res, rej) { resolve = res; reject = rej; });
      return { promise: promise, resolve: resolve, reject: reject };
    };
  }
  if (typeof Promise.try !== 'function') {
    Promise.try = function(fn) {
      var args = Array.prototype.slice.call(arguments, 1);
      return new Promise(function(resolve) {
        resolve(fn.apply(undefined, args));
      });
    };
  }
  if (typeof Map.prototype.getOrInsert !== 'function') {
    Map.prototype.getOrInsert = function(key, value) {
      if (this.has(key)) return this.get(key);
      this.set(key, value);
      return value;
    };
  }
  if (typeof Map.prototype.getOrInsertComputed !== 'function') {
    Map.prototype.getOrInsertComputed = function(key, cb) {
      if (this.has(key)) return this.get(key);
      var value = cb(key);
      this.set(key, value);
      return value;
    };
  }
  if (typeof WeakMap.prototype.getOrInsert !== 'function') {
    WeakMap.prototype.getOrInsert = function(key, value) {
      if (this.has(key)) return this.get(key);
      this.set(key, value);
      return value;
    };
  }
  if (typeof WeakMap.prototype.getOrInsertComputed !== 'function') {
    WeakMap.prototype.getOrInsertComputed = function(key, cb) {
      if (this.has(key)) return this.get(key);
      var value = cb(key);
      this.set(key, value);
      return value;
    };
  }
  if (typeof Array.prototype.findLast !== 'function') {
    Array.prototype.findLast = function(cb, thisArg) {
      for (var i = this.length - 1; i >= 0; i--) {
        if (cb.call(thisArg, this[i], i, this)) return this[i];
      }
      return undefined;
    };
  }
  if (typeof Array.prototype.toSpliced !== 'function') {
    Array.prototype.toSpliced = function() {
      var copy = this.slice();
      Array.prototype.splice.apply(copy, arguments);
      return copy;
    };
  }
  if (typeof Array.prototype.at !== 'function') {
    Array.prototype.at = function(n) {
      n = Math.trunc(n) || 0;
      if (n < 0) n += this.length;
      if (n < 0 || n >= this.length) return undefined;
      return this[n];
    };
  }
  if (typeof Set.prototype.intersection !== 'function') {
    Set.prototype.intersection = function(other) {
      var out = new Set();
      this.forEach(function(v) { if (other && typeof other.has === 'function' && other.has(v)) out.add(v); });
      return out;
    };
  }
  if (typeof Object.hasOwn !== 'function') {
    Object.hasOwn = function(obj, prop) {
      return Object.prototype.hasOwnProperty.call(obj, prop);
    };
  }
  if (typeof Math.sumPrecise !== 'function') {
    Math.sumPrecise = function(items) {
      var sum = 0;
      for (var v of items) sum += Number(v);
      return sum;
    };
  }
  if (typeof Uint8Array.fromBase64 !== 'function') {
    Uint8Array.fromBase64 = function(str) {
      var bin = atob(str);
      var bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return bytes;
    };
  }
  if (typeof Uint8Array.prototype.toBase64 !== 'function') {
    Uint8Array.prototype.toBase64 = function() {
      var bin = '';
      for (var i = 0; i < this.length; i++) bin += String.fromCharCode(this[i]);
      return btoa(bin);
    };
  }
  if (typeof Uint8Array.prototype.toHex !== 'function') {
    Uint8Array.prototype.toHex = function() {
      var hex = '';
      for (var i = 0; i < this.length; i++) hex += this[i].toString(16).padStart(2, '0');
      return hex;
    };
  }
})();
`;
