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
          return;
        }
        try {
          (function () { "use strict"; eval(text); })();
        } catch (e) {
          console.error("[MapTimer Loader] eval error:", e);
        }
      } else {
        console.error("[MapTimer Loader] fetch failed:", res.status);
      }
    },
    onerror: function () { console.error("[MapTimer Loader] network error"); }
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
