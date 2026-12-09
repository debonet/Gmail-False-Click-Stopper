(() => {
  'use strict';

  const aSettings = globalThis.GmailFalseClickSettings;
  const eForm = document.getElementById('settings-form');
  const eGrow = document.getElementById('ms-grow');
  const eFade = document.getElementById('ms-fade');
  const eRestore = document.getElementById('restore-defaults');
  const eStatus = document.getElementById('settings-status');

  function fShowStatus(sMessage) {
    eStatus.textContent = sMessage;
  }

  function fSetInputs(aValue) {
    eGrow.value = String(aValue.msGrow);
    eFade.value = String(aValue.msFade);
  }

  // @implements s-ovygte@1ef819b
  // @tested-by #t-6a0sem
  async function fSaveInputs() {
    try {
      const aSaved = await aSettings.fpaSave({
        msGrow: Number(eGrow.value), msFade: Number(eFade.value),
      });
      fSetInputs(aSaved);
      fShowStatus('Settings saved. New animations will use these timings.');
    } catch {
      fShowStatus('Could not save settings. Try again.');
    }
  }

  // @implements s-ovygte@1ef819b
  // @tested-by #t-6a0sem
  async function fInitialize() {
    try {
      fSetInputs(await aSettings.fpaLoad());
    } catch {
      fSetInputs(aSettings.aDefaults);
      fShowStatus('Could not load saved settings. Defaults are shown.');
    }
    // @implements s-xbvef8@ab9ca60
    // @implements s-yxa6d4@9e15a0a
    // @tested-by #t-6a0sem
    eForm.addEventListener('submit', eEvent => {
      eEvent.preventDefault();
      if (eForm.reportValidity()) fSaveInputs();
    });
    // @implements s-b2k8g9@6307e2b
    eRestore.addEventListener('click', eEvent => {
      eEvent.preventDefault();
      fSetInputs(aSettings.aDefaults);
      fSaveInputs();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', fInitialize, { once: true });
  } else {
    fInitialize();
  }
})();
