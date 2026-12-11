(() => {
  'use strict';

  const aDefaults = Object.freeze({ msGrow: 700, msFade: 250, bDebug: false });
  const nMinimum = 100, nMaximum = 2000, nStep = 50;

  // @implements s-84cpu4@81b72c9
  // @tested-by #t-6a0sem
  function faNormalize(aValue = {}) {
    const fNormalizeValue = (sKey) => {
      const nValue = aValue[sKey];
      return Number.isInteger(nValue)
          && nValue >= nMinimum
          && nValue <= nMaximum
          && (nValue - nMinimum) % nStep === 0
        ? nValue
        : aDefaults[sKey];
    };
    return {
      msGrow: fNormalizeValue('msGrow'),
      msFade: fNormalizeValue('msFade'),
      bDebug: typeof aValue.bDebug === 'boolean' ? aValue.bDebug : aDefaults.bDebug,
    };
  }

  // @implements s-6uy4go@111b26f
  // @tested-by #t-9kxgp4
  async function fpaLoad() {
    return faNormalize(await chrome.storage.local.get(null));
  }

  // @tested-by #t-9kxgp4
  async function fpaSave(aValue) {
    const aNormalized = faNormalize(aValue);
    await chrome.storage.local.set(aNormalized);
    return aNormalized;
  }

  globalThis.GmailFalseClickSettings = Object.freeze({
    aDefaults, faNormalize, fpaLoad, fpaSave,
  });
})();
