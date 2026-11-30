/** Age gate (components/trust/LegalDisclaimerModal): shared by the client component and the root layout. */
export const AGE_GATE_STORAGE_KEY = 'legal_consent_v1';
export const AGE_GATE_EXIT_URL = 'https://google.com';

/**
 * Inline, pre-paint (rendered in the root layout before the page):
 * - returning visitors (already agreed): marks <html data-age-decided> so CSS hides the
 *   server-rendered gate before it is ever painted;
 * - first visit, before React hydrates: makes the two buttons work immediately (agree = remember +
 *   hide, exit = leave). After hydration the component handles clicks (with its success animation).
 */
export const AGE_GATE_SCRIPT = `(function(){var k=${JSON.stringify(AGE_GATE_STORAGE_KEY)},d=document.documentElement;try{if(localStorage.getItem(k))d.setAttribute('data-age-decided','')}catch(e){}document.addEventListener('click',function(e){if(window.__scmAgeGateHydrated||!e.target||!e.target.closest)return;if(e.target.closest('[data-age-agree]')){try{localStorage.setItem(k,'true')}catch(x){}d.setAttribute('data-age-decided','')}else if(e.target.closest('[data-age-exit]')){window.location.href=${JSON.stringify(AGE_GATE_EXIT_URL)}}},true)})();`;
