/**
 * Copyright 2018 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *     http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// If the loader is already loaded, just stop.
if (!self.define) {
  let registry = {};

  // Used for `eval` and `importScripts` where we can't get script URL by other means.
  // In both cases, it's safe to use a global var because those functions are synchronous.
  let nextDefineUri;

  const singleRequire = (uri, parentUri) => {
    uri = new URL(uri + ".js", parentUri).href;
    return registry[uri] || (
      
        new Promise(resolve => {
          if ("document" in self) {
            const script = document.createElement("script");
            script.src = uri;
            script.onload = resolve;
            document.head.appendChild(script);
          } else {
            nextDefineUri = uri;
            importScripts(uri);
            resolve();
          }
        })
      
      .then(() => {
        let promise = registry[uri];
        if (!promise) {
          throw new Error(`Module ${uri} didn’t register its module`);
        }
        return promise;
      })
    );
  };

  self.define = (depsNames, factory) => {
    const uri = nextDefineUri || ("document" in self ? document.currentScript.src : "") || location.href;
    if (registry[uri]) {
      // Module is already loading or loaded.
      return;
    }
    let exports = {};
    const require = depUri => singleRequire(depUri, uri);
    const specialDeps = {
      module: { uri },
      exports,
      require
    };
    registry[uri] = Promise.all(depsNames.map(
      depName => specialDeps[depName] || require(depName)
    )).then(deps => {
      factory(...deps);
      return exports;
    });
  };
}
define(['./workbox-7e5eb42b'], (function (workbox) { 'use strict';

  self.skipWaiting();
  workbox.clientsClaim();
  /**
   * The precacheAndRoute() method efficiently caches and responds to
   * requests for URLs in the manifest.
   * See https://goo.gl/S9QRab
   */
  workbox.precacheAndRoute([{
    "url": "registerSW.js",
    "revision": "1872c500de691dce40960bb85481de07"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "607e4d8b4e0e4044dacdb5709a52f295"
  }, {
    "url": "pwa-512x512.png",
    "revision": "b90c362a166c507cb0bac0bd69e4f0c7"
  }, {
    "url": "pwa-192x192.png",
    "revision": "0a2711d05474560d317d63e103904119"
  }, {
    "url": "index.html",
    "revision": "b0e492d87eda2fb33801c8a37ec43d14"
  }, {
    "url": "icon.svg",
    "revision": "fd7d6bb88fd440e2fd8bfb6ce2bf1317"
  }, {
    "url": "apple-touch-icon.png",
    "revision": "04381640262d6362af3ccf3807b06f0f"
  }, {
    "url": "assets/web-Czfbd8Pt.js",
    "revision": null
  }, {
    "url": "assets/index-Czs0CT6p.js",
    "revision": null
  }, {
    "url": "assets/index-CfSWQn3j.css",
    "revision": null
  }, {
    "url": "apple-touch-icon.png",
    "revision": "04381640262d6362af3ccf3807b06f0f"
  }, {
    "url": "icon.svg",
    "revision": "fd7d6bb88fd440e2fd8bfb6ce2bf1317"
  }, {
    "url": "pwa-192x192.png",
    "revision": "0a2711d05474560d317d63e103904119"
  }, {
    "url": "pwa-512x512.png",
    "revision": "b90c362a166c507cb0bac0bd69e4f0c7"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "607e4d8b4e0e4044dacdb5709a52f295"
  }, {
    "url": "manifest.webmanifest",
    "revision": "78b3ebfefff797369cb41b739343d35b"
  }], {});
  workbox.cleanupOutdatedCaches();
  workbox.registerRoute(new workbox.NavigationRoute(workbox.createHandlerBoundToURL("index.html")));

}));
