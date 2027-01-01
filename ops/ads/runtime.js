// Inlined only by the release-bound public edge. No document or storage bridge.
(() => {
  const script = document.currentScript;
  const slot = document.querySelector('[data-om-stripe]');
  const surface = slot?.parentElement;
  const clean = () =>
    location.origin === 'https://openmermaid.org' &&
    location.href === script.dataset.url &&
    self === top &&
    navigator.globalPrivacyControl !== true;
  if (!slot || !clean() || !window.IntersectionObserver || !window.ResizeObserver) return;
  const fc = (window.googlefc ??= {});
  const queue = (fc.callbackQueue ??= []);
  const choices = document.querySelector('[data-om-choices]');
  const status = (value) => {
    slot.dataset.omState = value;
  };
  let checking = false,
    loaded = false,
    near = false,
    ended = false,
    sent = false,
    eu = false,
    us = false;
  let size, timer;
  const stop = () => {
    ended = true;
    clearTimeout(timer);
    slot.remove();
    surface.dataset.omState = 'stopped';
  };
  // An empty unit must not collapse the reserved space or trigger another request.
  new MutationObserver(() => {
    if (sent && slot.dataset.adStatus === 'unfilled') stop();
  }).observe(slot, { attributes: true, attributeFilter: ['data-ad-status'] });
  const measure = () => {
    const width = surface.clientWidth;
    return width >= 728 ? [728, 90] : width >= 468 ? [468, 60] : width >= 320 ? [320, 100] : null;
  };
  const attempt = async () => {
    if (
      checking ||
      ended ||
      sent ||
      !loaded ||
      !near ||
      !eu ||
      !us ||
      document.hidden ||
      !measure()
    )
      return;
    checking = true;
    try {
      const response = await fetch(location.pathname, {
        method: 'HEAD',
        cache: 'no-store',
        credentials: 'omit',
        redirect: 'error',
        referrerPolicy: 'no-referrer',
        signal: AbortSignal.timeout(2200),
      });
      if (!response.ok || response.headers.get('X-OM-Stripe') !== script.dataset.release)
        return stop();
    } catch {
      return stop();
    } finally {
      checking = false;
    }
    if (ended || sent || !near || document.hidden || !eu || !us) return;
    if (!clean()) return stop();
    size = measure();
    if (!size) return;
    sent = true;
    clearTimeout(timer);
    slot.style.width = size[0] + 'px';
    slot.style.height = size[1] + 'px';
    slot.className = 'adsbygoogle';
    slot.dataset.adClient = script.dataset.client;
    slot.dataset.adSlot = script.dataset.slot;
    status('requested');
    try {
      // Never queue an ad for later replay by a missing or blocked library.
      if (
        typeof window.adsbygoogle?.push !== 'function' ||
        window.adsbygoogle.push === Array.prototype.push
      )
        return stop();
      window.adsbygoogle.push({});
    } catch {
      stop();
    }
  };
  const observe = new IntersectionObserver(
    ([entry]) => {
      near = entry.isIntersecting;
      attempt();
    },
    { rootMargin: '200px' },
  );
  observe.observe(surface);
  new ResizeObserver(() => {
    if (sent && surface.clientWidth < size[0]) return stop();
    attempt();
  }).observe(surface);
  const checkUrl = () => {
    if (!clean()) stop();
  };
  addEventListener('hashchange', checkUrl);
  addEventListener('popstate', checkUrl);
  addEventListener('pagehide', stop, { once: true });
  document.addEventListener('visibilitychange', attempt);
  status('pending');
  // Google's default US opt-out link stays enabled. An initial decision
  // never overrides subsequent GPP changes or GPC.
  queue.push({
    INITIAL_US_STATES_OPT_OUT_DATA_READY() {
      try {
        const state = fc.usstatesoptout.getInitialUsStatesOptOutStatus();
        if (state === 1) us = true;
        else if (state === 2 && typeof window.__gpp === 'function') {
          window.__gpp('addEventListener', (event, ok) => {
            if (
              !ok ||
              event?.eventName !== 'listenerRegistered' ||
              event.pingData?.signalStatus !== 'ready'
            )
              return stop();
            us = true;
            attempt();
          });
        } else return stop();
        attempt();
      } catch {
        stop();
      }
    },
  });
  queue.push({
    CONSENT_API_READY() {
      try {
        window.__tcfapi('addEventListener', 2, (data, ok) => {
          if (!ok || !data || data.cmpStatus === 'error') return stop();
          const grantedBefore = eu;
          eu = false;
          if (data.gdprApplies === true && typeof fc.showRevocationMessage === 'function') {
            choices.hidden = false;
            choices.onclick = () => {
              stop();
              window.googlefc.callbackQueue.push({
                CONSENT_API_READY: () => window.googlefc.showRevocationMessage(),
              });
            };
          }
          if (
            data.cmpStatus !== 'loaded' ||
            !['tcloaded', 'useractioncomplete'].includes(data.eventStatus)
          ) {
            if (grantedBefore) stop();
            return;
          }
          if (data.gdprApplies === false) eu = true;
          else if (data.gdprApplies === true) {
            const consents = data.purpose?.consents;
            const allowed =
              data.vendor?.consents?.[755] === true &&
              [1, 3, 4].every((p) => consents?.[p] === true) &&
              [2, 7, 9, 10].every(
                (p) =>
                  consents?.[p] === true ||
                  (data.vendor?.legitimateInterests?.[755] === true &&
                    data.purpose?.legitimateInterests?.[p] === true),
              );
            if (!allowed) {
              if (grantedBefore || data.eventStatus === 'useractioncomplete') stop();
              return;
            }
            eu = true;
          } else return stop();
          attempt();
        });
      } catch {
        stop();
      }
    },
  });
  if (!measure()) return stop();
  const loader = document.createElement('script');
  loader.async = true;
  loader.crossOrigin = 'anonymous';
  loader.nonce = script.nonce;
  loader.src =
    'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' +
    script.dataset.client;
  loader.onerror = stop;
  timer = setTimeout(stop, 8000);
  loader.onload = () => {
    clearTimeout(timer);
    loaded = true;
    attempt();
  };
  document.head.append(loader);
})();
