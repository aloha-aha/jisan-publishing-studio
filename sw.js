/* 생초짜 AI 전자책 출판실 · JiSan — 최소 서비스워커
 * 전략: 네트워크 우선(network-first) + 캐시 폴백.
 *  - 온라인일 때는 항상 최신본을 받아 화면에 보여 주고, 받은 사본을 캐시에 갱신한다.
 *  - 오프라인이거나 네트워크가 실패할 때만 캐시 사본을 쓴다. (최신본 즉시 반영 우선)
 * HTTP(S) 보안 컨텍스트에서만 등록되며, 그 밖에서는 index.html 쪽 가드로 실행되지 않는다.
 */
'use strict';

var CACHE = 'jisan-publishing-studio-v3';
var SCOPE = '/jisan-publishing-studio/';
var CORE = [
  './',
  './index.html',
  './orange3.html',
  './manifest.json',
  './icon-192.png?v=2',
  './icon-512.png?v=2',
  './apple-touch-icon.png?v=2'
];

self.addEventListener('install', function (event) {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      // 개별 add 실패가 install 전체를 막지 않도록 하나씩 담는다.
      return Promise.all(CORE.map(function (url) {
        return cache.add(new Request(url, { cache: 'reload' })).catch(function () {});
      }));
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        return key === CACHE ? null : caches.delete(key);
      }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;

  var url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;
  if (url.pathname.indexOf(SCOPE) !== 0) return;

  event.respondWith(
    fetch(req, { cache: 'no-store' })
      .then(function (res) {
        if (res && res.ok && res.type === 'basic') {
          var copy = res.clone();
          caches.open(CACHE).then(function (cache) { cache.put(req, copy); }).catch(function () {});
        }
        return res;
      })
      .catch(function () {
        return caches.match(req, { ignoreSearch: true }).then(function (hit) {
          if (hit) return hit;
          // 페이지 이동 요청이면 앱 셸(index.html)로 폴백
          if (req.mode === 'navigate') {
            return caches.match('./index.html').then(function (shell) {
              return shell || Response.error();
            });
          }
          return Response.error();
        });
      })
  );
});
