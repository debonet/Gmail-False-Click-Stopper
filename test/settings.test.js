// @spec specs/settings.md
const aAssert = require('node:assert/strict');
const { readFileSync: fsReadFile } = require('node:fs');
const { resolve: fsResolve } = require('node:path');
const { runInNewContext: fRunInNewContext } = require('node:vm');
const { test } = require('node:test');

const sProjectRoot = fsResolve(__dirname, '..');

function faLoadSettings(aStored = {}, sVersionName) {
  const aMemory = { ...aStored };
  const aStorage = {
    get: async () => ({ ...aMemory }),
    set: async aNext => Object.assign(aMemory, aNext),
  };
  const aChrome = {
    storage: { local: aStorage },
    runtime: { getManifest: () => ({ version_name: sVersionName }) },
  };
  const aContext = { chrome: aChrome, globalThis: null };
  aContext.globalThis = aContext;
  fRunInNewContext(
    fsReadFile(fsResolve(sProjectRoot, 'settings.js'), 'utf8'), aContext,
  );
  return { api: aContext.GmailFalseClickSettings, memory: aMemory, storage: aStorage };
}

/* {#t-d8uka1} */ test('a diagnostics build enables tracing on a fresh install', async () => {
  // @proves s-xpbnye@f4af9ac
  const aSettings = faLoadSettings({}, '1.1.18 Diagnostics');
  aAssert.equal((await aSettings.api.fpaLoad()).bDebug, true);
  await aSettings.api.fpaSave({ bDebug: false });
  aAssert.equal((await aSettings.api.fpaLoad()).bDebug, false);
});

/* {#t-ze4c50} */ test('animation settings expose bounded values and stable defaults', () => {
  // @proves s-ovygte@1ef819b
  // @proves s-xbvef8@ab9ca60
  // @proves s-yxa6d4@9e15a0a
  const aSettings = faLoadSettings().api;
  aAssert.deepEqual({ ...aSettings.aDefaults }, { msGrow: 700, msFade: 250, bDebug: false });
  aAssert.deepEqual(
    { ...aSettings.faNormalize({ msGrow: 1000, msFade: 1500 }) },
    { msGrow: 1000, msFade: 1500, bDebug: false },
  );
  aAssert.deepEqual(
    { ...aSettings.faNormalize({ msGrow: 99, msFade: 2050 }) },
    { msGrow: 700, msFade: 250, bDebug: false },
  );
});

/* {#t-9kxgp4} */ test('animation settings load and save through local extension storage', async () => {
  // @proves s-6uy4go@111b26f
  const aSettings = faLoadSettings({ msGrow: 950, msFade: 500 });
  aAssert.deepEqual(
    { ...(await aSettings.api.fpaLoad()) },
    { msGrow: 950, msFade: 500, bDebug: false },
  );
  await aSettings.api.fpaSave({ msGrow: 1200, msFade: 350 });
  aAssert.deepEqual(aSettings.memory, { msGrow: 1200, msFade: 350, bDebug: false });
});

/* {#t-6a0sem} */ test('options page saves durations and visual diagnostics and restores defaults', async () => {
  // @proves s-ovygte@1ef819b
  // @proves s-xbvef8@ab9ca60
  // @proves s-yxa6d4@9e15a0a
  // @proves s-b2k8g9@6307e2b
  // @proves s-6uy4go@111b26f
  // @proves s-84cpu4@81b72c9
  const sOptionsMarkup = fsReadFile(fsResolve(sProjectRoot, 'options.html'), 'utf8');
  aAssert.match(sOptionsMarkup, /id="ms-grow"[^>]+min="100"[^>]+max="2000"[^>]+step="50"/);
  aAssert.match(sOptionsMarkup, /id="ms-fade"[^>]+min="100"[^>]+max="2000"[^>]+step="50"/);
  aAssert.match(sOptionsMarkup, /id="visual-debug"[^>]+type="checkbox"/);
  const aSettings = faLoadSettings();
  const aElements = new Map();
  for (const sId of ['settings-form','ms-grow','ms-fade','visual-debug','restore-defaults','settings-status']) {
    const aListeners = new Map();
    aElements.set(sId, {
      value: '', textContent: '', checked: false,
      addEventListener: (sType, fListener) => aListeners.set(sType, fListener),
      dispatch: (sType, aEvent = {}) => aListeners.get(sType)?.(aEvent),
      reportValidity: () => true,
      setAttribute() {},
      removeAttribute() {},
    });
  }
  const aContext = {
    GmailFalseClickSettings: aSettings.api,
    chrome: { storage: { local: {
      ...aSettings.storage,
    } } },
    document: {
      readyState: 'complete',
      getElementById: sId => aElements.get(sId),
    },
    globalThis: null,
  };
  aContext.globalThis = aContext;
  fRunInNewContext(
    fsReadFile(fsResolve(sProjectRoot, 'options.js'), 'utf8'), aContext,
  );
  await new Promise(fResolve => setImmediate(fResolve));
  aAssert.equal(aElements.get('ms-grow').value, '700');
  aAssert.equal(aElements.get('ms-fade').value, '250');
  aAssert.equal(aElements.get('visual-debug').checked, false);

  aElements.get('ms-grow').value = '1050';
  aElements.get('ms-fade').value = '600';
  aElements.get('visual-debug').checked = true;
  let bPrevented = false;
  aElements.get('settings-form').dispatch('submit', {
    preventDefault: () => { bPrevented = true; },
  });
  await new Promise(fResolve => setImmediate(fResolve));
  aAssert.equal(bPrevented, true);
  aAssert.deepEqual(aSettings.memory, { msGrow: 1050, msFade: 600, bDebug: true });
  aAssert.equal((await aSettings.api.fpaLoad()).bDebug, true);

  aElements.get('restore-defaults').dispatch('click', {
    preventDefault() {},
  });
  await new Promise(fResolve => setImmediate(fResolve));
  aAssert.deepEqual(aSettings.memory, { msGrow: 700, msFade: 250, bDebug: false });
  aAssert.equal(aElements.get('visual-debug').checked, false);
});
