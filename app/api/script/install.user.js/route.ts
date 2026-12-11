import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyToken } from '@/lib/auth';
import { SCRIPT_VERSION } from '@/lib/script-meta';

// GET /api/script/install.user.js?token=JWT
// Serwuje LOADER â€“ maĹ‚y skrypt, ktĂłry Ĺ‚aduje wĹ‚aĹ›ciwy kod z serwera (ochrona oryginaĹ‚u).
export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get('token');

  if (!token) {
    return jsError('Missing token. Go to the site and click "Install Script".');
  }

  const payload = await verifyToken(token);
  if (!payload) {
    return jsError('Invalid or expired token. Log in again.');
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    include: {
      apiKeys: { where: { active: true }, orderBy: { createdAt: 'desc' }, take: 1 },
    },
  });

  if (!user || user.apiKeys.length === 0) {
    return jsError('No active API key. Generate one on the site first.');
  }

  const proto = request.headers.get('x-forwarded-proto') || 'https';
  const host = request.headers.get('host') || 'localhost:3000';
  const backendUrl = `${proto}://${host}`;
  const scriptUrl = `${backendUrl}/api/script/serve.user.js?token=${encodeURIComponent(token)}&v=${SCRIPT_VERSION}`;
  const installUrl = `${backendUrl}/api/script/install.user.js?token=${encodeURIComponent(token)}`;

  const loader = generateLoader(scriptUrl, installUrl, backendUrl, SCRIPT_VERSION);

  return new NextResponse(loader, {
    headers: {
      'Content-Type': 'text/javascript; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function generateLoader(scriptUrl: string, installUrl: string, backendUrl: string, version: string): string {
  const urlEscaped = scriptUrl.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  const installEscaped = installUrl.replace(/\\/g, '\\\\');
  let connectHost = 'guardiansofsouls.up.railway.app';
  try {
    connectHost = new URL(backendUrl).host || connectHost;
  } catch {
    /* keep default */
  }
  return `// ==UserScript==
// @name         Margonem Map Timer
// @namespace    http://tampermonkey.net/
// @version      ${version}
// @description  Loader - laduje skrypt z serwera (Guardians of Souls Map Timer)
// @author       Lucek
// @match        https://*.margonem.com/*
// @run-at       document-start
// @updateURL    ${installEscaped}
// @downloadURL  ${installEscaped}
// @connect      ${connectHost}
// @connect      *.railway.app
// @connect      *.up.railway.app
// @grant        GM_xmlhttpRequest
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        unsafeWindow
// ==/UserScript==

(function () {
  "use strict";
  if (window !== window.top) return;
  var page = window;
  try { if (typeof unsafeWindow !== "undefined" && unsafeWindow) page = unsafeWindow; } catch (e) {}
  var released = false;
  var lock = null;
  var poll = null;
  var original;
  var wrapped;
  var get = function () { return wrapped; };
  function detach() {
    clearTimeout(poll);
    try {
      if (Object.getOwnPropertyDescriptor(page, "Lock") && Object.getOwnPropertyDescriptor(page, "Lock").get !== get) return;
      if (original === undefined) delete page.Lock;
      else Object.defineProperty(page, "Lock", { value: original, configurable: true, writable: true, enumerable: true });
    } catch (e) {}
  }
  function pin(native) {
    native = native || (page.Engine && page.Engine.interface && page.Engine.interface.lock);
    var keys = native && native.check && native.check();
    if (!Array.isArray(keys) || !keys.length) return;
    if (!keys.includes("gos")) keys.push("gos");
    detach();
    lock = native;
    return lock;
  }
  function release() {
    if (released) return;
    released = true;
    detach();
    try { if (lock && lock.check && lock.check().includes("gos")) lock.unlock("gos"); } catch (e) {}
    lock = null;
  }
  try { page.__gosReleaseLock = release; } catch (e) {}
  if (!("Lock" in page)) try {
    Object.defineProperty(page, "Lock", {
      configurable: true,
      get: get,
      set: function (value) {
        original = wrapped = value;
        if (typeof value !== "function") return;
        wrapped = new Proxy(value, {
          construct: function (target, args, type) {
            var native = Reflect.construct(target, args, type);
            var keys = args[0];
            if (Array.isArray(keys) && keys.includes("game_init") && keys.includes("loader")) pin(native);
            return native;
          }
        });
      }
    });
  } catch (e) {}
  (function watch() {
    if (pin()) return;
    if (page.Engine && page.Engine.interfaceStart) release();
    else poll = setTimeout(watch, 5);
  })();
  setTimeout(release, 20000);
  var url = "${urlEscaped}";
  url += (url.indexOf("?") >= 0 ? "&" : "?") + "_=" + Date.now();
  GM_xmlhttpRequest({
    method: "GET",
    url: url,
    nocache: true,
    onload: function (res) {
      if (res.status >= 200 && res.status < 300) {
        var text = String(res.responseText || "");
        if (text.indexOf("// ERROR:") === 0 || text.indexOf("Margonem Map Timer") === -1) {
          console.error("[MapTimer Loader] rejected unexpected response");
          release();
          return;
        }
        try {
          (function () { "use strict"; eval(text); })();
        } catch (e) {
          console.error("[MapTimer Loader] eval error:", e);
          release();
        }
      } else {
        console.error("[MapTimer Loader] fetch failed:", res.status);
        release();
      }
    },
    onerror: function () { console.error("[MapTimer Loader] network error"); release(); }
  });
})();
`;
}

function jsError(msg: string) {
  return new NextResponse(`// ERROR: ${msg}`, {
    status: 401,
    headers: { 'Content-Type': 'text/javascript; charset=utf-8' },
  });
}
