/**
 * Runtime polyfills for older Android System WebViews.
 *
 * Many phones (especially where Google Play can't update "Android System WebView")
 * still run Chromium 80–98. Newer APIs used by Sillon or its dependencies are missing
 * there and throw at runtime. Everything here is a no-op on modern engines.
 */

/* eslint-disable @typescript-eslint/no-explicit-any */

// CanvasRenderingContext2D.roundRect — Chrome 99+
(function polyfillRoundRect() {
  if (typeof window === 'undefined') return;
  const targets: any[] = [];
  if (typeof CanvasRenderingContext2D !== 'undefined') targets.push(CanvasRenderingContext2D.prototype);
  if (typeof (window as any).Path2D !== 'undefined') targets.push((window as any).Path2D.prototype);
  if (typeof (window as any).OffscreenCanvasRenderingContext2D !== 'undefined') {
    targets.push((window as any).OffscreenCanvasRenderingContext2D.prototype);
  }
  for (const proto of targets) {
    if (typeof proto.roundRect === 'function') continue;
    proto.roundRect = function roundRect(
      this: CanvasPath,
      x: number,
      y: number,
      w: number,
      h: number,
      radii?: number | DOMPointInit | (number | DOMPointInit)[]
    ) {
      const toNum = (r: unknown): number =>
        typeof r === 'number' ? r : r && typeof (r as DOMPointInit).x === 'number' ? (r as DOMPointInit).x! : 0;
      let list: number[];
      if (Array.isArray(radii)) list = radii.map(toNum);
      else list = [toNum(radii ?? 0)];
      let tl: number, tr: number, br: number, bl: number;
      switch (list.length) {
        case 0: tl = tr = br = bl = 0; break;
        case 1: tl = tr = br = bl = list[0]; break;
        case 2: tl = br = list[0]; tr = bl = list[1]; break;
        case 3: tl = list[0]; tr = bl = list[1]; br = list[2]; break;
        default: [tl, tr, br, bl] = list; break;
      }
      const maxR = Math.max(0, Math.min(Math.abs(w), Math.abs(h)) / 2);
      const c = (r: number) => Math.max(0, Math.min(r || 0, maxR));
      tl = c(tl); tr = c(tr); br = c(br); bl = c(bl);
      this.moveTo(x + tl, y);
      this.lineTo(x + w - tr, y);
      this.arcTo(x + w, y, x + w, y + tr, tr);
      this.lineTo(x + w, y + h - br);
      this.arcTo(x + w, y + h, x + w - br, y + h, br);
      this.lineTo(x + bl, y + h);
      this.arcTo(x, y + h, x, y + h - bl, bl);
      this.lineTo(x, y + tl);
      this.arcTo(x, y, x + tl, y, tl);
      this.closePath();
    };
  }
})();

// Object.hasOwn — Chrome 93+
if (typeof (Object as any).hasOwn !== 'function') {
  Object.defineProperty(Object, 'hasOwn', {
    value: (obj: object, key: PropertyKey) => Object.prototype.hasOwnProperty.call(obj, key),
    configurable: true,
    writable: true,
  });
}

// Array/String .at — Chrome 92+
function defineAt(proto: any) {
  if (typeof proto.at === 'function') return;
  Object.defineProperty(proto, 'at', {
    value: function at(this: any, n: number) {
      n = Math.trunc(n) || 0;
      if (n < 0) n += this.length;
      if (n < 0 || n >= this.length) return undefined;
      return this[n];
    },
    configurable: true,
    writable: true,
  });
}
defineAt(Array.prototype);
defineAt(String.prototype);

// Array.prototype.findLast / findLastIndex — Chrome 97+
if (typeof (Array.prototype as any).findLast !== 'function') {
  Object.defineProperty(Array.prototype, 'findLast', {
    value: function findLast(this: any[], fn: (v: any, i: number, a: any[]) => boolean, thisArg?: any) {
      for (let i = this.length - 1; i >= 0; i--) if (fn.call(thisArg, this[i], i, this)) return this[i];
      return undefined;
    },
    configurable: true,
    writable: true,
  });
}
if (typeof (Array.prototype as any).findLastIndex !== 'function') {
  Object.defineProperty(Array.prototype, 'findLastIndex', {
    value: function findLastIndex(this: any[], fn: (v: any, i: number, a: any[]) => boolean, thisArg?: any) {
      for (let i = this.length - 1; i >= 0; i--) if (fn.call(thisArg, this[i], i, this)) return i;
      return -1;
    },
    configurable: true,
    writable: true,
  });
}

// String.prototype.replaceAll — Chrome 85+
if (typeof (String.prototype as any).replaceAll !== 'function') {
  Object.defineProperty(String.prototype, 'replaceAll', {
    value: function replaceAll(this: string, search: string | RegExp, replacement: any) {
      if (search instanceof RegExp) return this.replace(search, replacement);
      return this.split(search).join(typeof replacement === 'function' ? replacement(search) : replacement);
    },
    configurable: true,
    writable: true,
  });
}

// structuredClone — Chrome 98+ (JSON-safe fallback is enough for app state)
if (typeof (globalThis as any).structuredClone !== 'function') {
  (globalThis as any).structuredClone = (v: unknown) =>
    v === undefined ? undefined : JSON.parse(JSON.stringify(v));
}

export {};
