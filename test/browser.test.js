const aAssert = require('node:assert/strict');
const { spawn: faSpawn } = require('node:child_process');
const { mkdtempSync: fsMakeTempDirectory, readFileSync: fsReadFile, readdirSync: fvReadDirectory, rmSync: fRemovePath } = require('node:fs');
const { tmpdir: fsTempDirectory } = require('node:os');
const { join: fsJoin, resolve: fsResolve } = require('node:path');
const aNet = require('node:net');
const { setTimeout: fpDelay } = require('node:timers/promises');
const { after: fAfter, before: fBefore, test } = require('node:test');


const sProjectRoot = fsResolve(__dirname, '..');
const sChromePath = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sExtensionSettings = fsReadFile(fsJoin(sProjectRoot, 'settings.js'), 'utf8');
const sExtensionSource = fsReadFile(fsJoin(sProjectRoot, 'smooth-list.js'), 'utf8');
const sExtensionStyles = fsReadFile(fsJoin(sProjectRoot, 'smooth-list.css'), 'utf8');
let aBrowser;
let aPage;
let sChromeStderr = '';
let xChromeExit = null;
let idCdpCommand = 0;
const aPendingCdpCommand = new Map();
const aExecutionContextByFrame = new Map();

function fpzListenPort() {
  return new Promise((fResolvePort, fReject) => {
    const aServer = aNet.createServer();
    aServer.once('error', fReject);
    aServer.listen(0, '127.0.0.1', () => {
      const { port: nPort } = aServer.address();
      aServer.close(() => fResolvePort(nPort));
    });
  });
}

async function fpsWaitForDebugger(nPort) {
  for (let nAttempt = 0; nAttempt < 100; nAttempt++) {
    try {
      const aResponse = await fetch(`http://127.0.0.1:${nPort}/json/list`);
      if (aResponse.ok) {
        const aTarget = (await aResponse.json()).find(aPageTarget => aPageTarget.type === 'page');
        if (aTarget) return aTarget.webSocketDebuggerUrl;
      }
    } catch {}
    await fpDelay(50);
  }
  throw new Error(`Chrome DevTools endpoint did not start; exit=${xChromeExit}; invocation=${aBrowser.spawnargs.join(' ')}; stderr=${sChromeStderr}`);
}

function fpxConnectCdp(sUrl) {
  const aSocket = new WebSocket(sUrl);
  aSocket.addEventListener('message', ({ data: aObservedState }) => {
    const aMessage = JSON.parse(aObservedState);
    if(aMessage.method==='Runtime.executionContextCreated') {
      const aContext=aMessage.params.context;
      if(aContext.auxData?.isDefault&&aContext.auxData.frameId) {
        aExecutionContextByFrame.set(aContext.auxData.frameId,aContext.id);
      }
      return;
    }
    if(aMessage.method==='Runtime.executionContextDestroyed') {
      for(const [sFrameId,nContextId] of aExecutionContextByFrame) {
        if(nContextId===aMessage.params.executionContextId) {
          aExecutionContextByFrame.delete(sFrameId);
        }
      }
      return;
    }
    if (!aMessage.id) return;
    const aPendingRequest = aPendingCdpCommand.get(aMessage.id);
    if (!aPendingRequest) return;
    aPendingCdpCommand.delete(aMessage.id);
    if (aMessage.error) aPendingRequest.reject(new Error(aMessage.error.message));
    else aPendingRequest.resolve(aMessage.result);
  });
  return new Promise((fResolveSocket, fReject) => {
    aSocket.addEventListener('open', () => fResolveSocket(aSocket), { once: true });
    aSocket.addEventListener('error', fReject, { once: true });
  });
}

function fpaCdpCommand(sMethod, aParams = {}) {
  const idCommand = ++idCdpCommand;
  return new Promise((fResolveCommand, fReject) => {
    aPendingCdpCommand.set(idCommand, { resolve: fResolveCommand, reject: fReject });
    aPage.send(JSON.stringify({ id: idCommand, method: sMethod, params: aParams }));
  });
}

async function fpxEvaluate(sExpression) {
  const aEvaluationResult = await fpaCdpCommand('Runtime.evaluate', {
    expression: sExpression,
    awaitPromise: true,
    returnByValue: true,
  });
  if (aEvaluationResult.exceptionDetails) throw new Error(aEvaluationResult.exceptionDetails.text);
  return aEvaluationResult.result.value;
}

async function fpxEvaluateInContext(sExpression,nContextId) {
  const aEvaluationResult = await fpaCdpCommand('Runtime.evaluate', {
    expression:sExpression,
    awaitPromise:true,
    returnByValue:true,
    contextId:nContextId,
  });
  if (aEvaluationResult.exceptionDetails) {
    throw new Error(aEvaluationResult.exceptionDetails.text);
  }
  return aEvaluationResult.result.value;
}

fBefore(async () => {
  for (const sProfileEntry of fvReadDirectory(fsJoin(sProjectRoot, 'tmp'))) {
    if (sProfileEntry.startsWith('chrome-test-')) fRemovePath(fsJoin(sProjectRoot, 'tmp', sProfileEntry), { recursive: true, force: true });
  }
  const nPort = await fpzListenPort();
  const sChromeProfile = fsMakeTempDirectory(fsJoin(sProjectRoot, 'tmp', 'chrome-test-'));
  aBrowser = faSpawn(sChromePath, [
    '--headless=new', '--no-sandbox', '--disable-gpu', '--no-first-run',
    `--user-data-dir=${sChromeProfile}`, `--remote-debugging-port=${nPort}`, 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'] });
  aBrowser.stderr.setEncoding('utf8');
  aBrowser.stderr.on('data', sChunk => { sChromeStderr += sChunk; });
  aBrowser.once('exit', (nExitCode, sExitSignal) => { xChromeExit = `${nExitCode}/${sExitSignal}`; });
  aBrowser.profile = sChromeProfile;
  const sDebuggerUrl = await fpsWaitForDebugger(nPort);
  aPage = await fpxConnectCdp(sDebuggerUrl);
  await fpaCdpCommand('Page.enable');
  await fpaCdpCommand('Runtime.enable');
  await fpaCdpCommand('Page.navigate', { url: 'data:text/html,<html><head></head><body></body></html>' });
  await fpDelay(100);
  await fpxEvaluate(`document.head.insertAdjacentHTML('beforeend', ${JSON.stringify(`<style>${sExtensionStyles}</style>`)});`);
  await fpxEvaluate(`document.body.innerHTML = ${JSON.stringify(`
    <table style="border-collapse:collapse;border-spacing:0"><tbody id="list">
      <tr class="zA" data-legacy-thread-id="old"><td><a id="old-link" href="#old">Old message</a><button aria-label="Archive">Archive</button><span aria-label="Drag handle">Drag</span></td></tr>
      <tr class="zA" data-legacy-thread-id="bottom"><td><a id="bottom-link" href="#bottom">Bottom message</a></td></tr>
    </tbody></table>`)};
    document.querySelectorAll('tr').forEach(eRow => { eRow.style.height = '60px'; eRow.style.display='table-row'; });
    window.extensionStorage = {};
    window.extensionStorageListeners = [];
    Object.defineProperty(window, 'chrome', { configurable:true, value:{storage:{
      local:{
        get:async()=>({...window.extensionStorage}),
        set:async aNext=>{
          const aChanges={};
          for(const [sKey,xValue] of Object.entries(aNext)) {
            aChanges[sKey]={oldValue:window.extensionStorage[sKey],newValue:xValue};
            window.extensionStorage[sKey]=xValue;
          }
          window.extensionStorageListeners.forEach(fListener=>fListener(aChanges,'local'));
        },
      },
      onChanged:{addListener:fListener=>window.extensionStorageListeners.push(fListener)},
    }}});
    eval(${JSON.stringify(sExtensionSettings)});
    eval(${JSON.stringify(sExtensionSource)})`);
});

/* {#t-81uy3s} */ test('visual diagnostics distinguish live rollup, removal copy and reveal', async () => {
  // @proves s-rvgmdq@38df55c
  // @proves s-uo4xxi@4b4077a
  const aOriginalSettings = await fpxEvaluate(`chrome.storage.local.get(null)`);
  await fpxEvaluate(`window.debugTestTable = document.querySelector('#list').innerHTML; chrome.storage.local.set({msGrow:2000,msFade:2000,bDebug:true})`);
  try {
    const aDebug = await fpxEvaluate(`(async () => {
      const eList = document.querySelector('#list');
      eList.insertAdjacentHTML('beforeend', '<tr class="zA" style="height:60px" data-legacy-thread-id="private-thread-id"><td>Private subject <button aria-label="Delete">Delete</button></td></tr>');
      await Promise.resolve();
      const eRollup = eList.lastElementChild;
      const eStartingVisual = document.querySelector('[data-gsl-visual][data-gsl-debug-kind="reveal"]');
      const sRevealColor = eStartingVisual && getComputedStyle(eStartingVisual).outlineColor;
      await new Promise(fResolve => setTimeout(fResolve, 2100));
      const eButton = eRollup.querySelector('button');
      eButton.addEventListener('click', () => {
        window.debugTestReplayHeight = Math.round(eRollup.getBoundingClientRect().height);
        eRollup.remove();
      }, {once: true});
      eButton.dispatchEvent(new PointerEvent('pointerdown', {bubbles:true}));
      eButton.click();
      const eRemoved = eRollup.previousElementSibling;
      eRemoved.remove();
      await Promise.resolve();
      const eCopy = document.querySelector('[data-gsl-visual][data-gsl-debug-kind="removal"]');
      const ePanel = document.querySelector('[data-gsl-debug-panel]');
      return {
        colors: [sRevealColor,getComputedStyle(eRollup).outlineColor,eCopy && getComputedStyle(eCopy).outlineColor],
        panelHitTest: ePanel && getComputedStyle(ePanel).pointerEvents,
        rowHitTest: getComputedStyle(eRollup).pointerEvents,
        trace: ePanel?.textContent,
      };
    })()`);
    aAssert.deepEqual(aDebug.colors, ['rgb(255, 192, 0)', 'rgb(0, 221, 255)', 'rgb(255, 61, 181)']);
    aAssert.equal(aDebug.panelHitTest, 'none');
    aAssert.equal(aDebug.rowHitTest, 'auto');
    aAssert.match(aDebug.trace, /R\d+ reveal: inserted/);
    aAssert.match(aDebug.trace, /R\d+ pointerdown/);
    aAssert.match(aDebug.trace, /R\d+ click/);
    aAssert.match(aDebug.trace, /R\d+ click held/);
    aAssert.match(aDebug.trace, /R\d+ removal copy: removed/);
    aAssert.doesNotMatch(aDebug.trace, /private-thread-id|Private subject/);
    await fpDelay(2150);
    const { trace: sTrace, height: rReplayHeight } = await fpxEvaluate(`({
      trace: document.querySelector('[data-gsl-debug-panel]').textContent,
      height: window.debugTestReplayHeight,
    })`);
    aAssert.match(sTrace, /R\d+ rollup: requested \d+px, actual \d+px/);
    aAssert.ok(rReplayHeight >= 0 && rReplayHeight < 60);
    aAssert.ok(sTrace.includes(`replay: row height ${rReplayHeight}px, control connected`));
    aAssert.match(sTrace, /R\d+ replayed click passed to Gmail/);
  } finally {
    await fpxEvaluate(`document.querySelector('[data-legacy-thread-id="private-thread-id"]')?.remove(); chrome.storage.local.set({msGrow:700,msFade:250,bDebug:false,...${JSON.stringify(aOriginalSettings)}}); location.hash='debug-test-done'; document.querySelector('#list').innerHTML=window.debugTestTable`);
    await fpDelay(100);
  }
  aAssert.equal(await fpxEvaluate(`!!document.querySelector('[data-gsl-debug-panel]')`), false);
});

/* {#t-rill6l} */ test('diagnostics show startup and an unmatched press without an animation', async () => {
  // @proves s-dg1k3o@938acff
  // @proves s-wbv3ds@b60f0e1
  const aInitial = await fpxEvaluate(`(async () => {
    await chrome.storage.local.set({bDebug:true});
    const ePanel = document.querySelector('[data-gsl-debug-panel]');
    return ePanel && {text:ePanel.textContent,top:ePanel.getBoundingClientRect().top};
  })()`);
  try {
    aAssert.match(aInitial?.text || '', /GFS .* diagnostics active/i);
    aAssert.ok(aInitial.top < 25);
    const aPress = await fpxEvaluate(`(() => {
      const eTable = document.createElement('table');
      eTable.innerHTML = '<tbody><tr><td><button aria-label="Delete">Delete</button></td></tr></tbody>';
      document.body.append(eTable);
      const eRow = eTable.querySelector('tr');
      const aBounds = eRow.getBoundingClientRect();
      eRow.querySelector('button').dispatchEvent(new PointerEvent('pointerdown', {bubbles:true}));
      eTable.remove();
      document.body.dispatchEvent(new PointerEvent('click', {bubbles:true}));
      return {top:aBounds.top,width:aBounds.width};
    })()`);
    await fpDelay(3100);
    const aState = await fpxEvaluate(`(() => {
      const eMarker = document.querySelector('[data-gsl-debug-press]');
      return {
        marker: eMarker && getComputedStyle(eMarker).borderColor,
        pointerEvents: eMarker && getComputedStyle(eMarker).pointerEvents,
        top: eMarker && eMarker.getBoundingClientRect().top,
        width: eMarker && eMarker.getBoundingClientRect().width,
        text: document.querySelector('[data-gsl-debug-panel]').textContent,
        animated: !!document.querySelector('[data-gsl-visual],[data-gsl-rollup]'),
      };
    })()`);
    aAssert.equal(aState.marker, 'rgb(255, 52, 77)');
    aAssert.equal(aState.pointerEvents, 'none');
    aAssert.equal(aState.top, aPress.top);
    aAssert.equal(aState.width, aPress.width);
    aAssert.match(aState.text, /pointerdown: delete/);
    aAssert.match(aState.text, /click: target outside message row/);
    aAssert.equal(aState.animated, false);
  } finally {
    await fpxEvaluate(`chrome.storage.local.set({bDebug:false})`);
  }
  aAssert.equal(await fpxEvaluate(`!!document.querySelector('[data-gsl-debug-press]')`), false);
});

fAfter(async () => {
  if (aPage) aPage.close();
  if (aBrowser) {
    if (aBrowser.exitCode === null && aBrowser.signalCode === null) {
      await new Promise(fResolveExit => {
        aBrowser.once('exit', fResolveExit);
        aBrowser.kill('SIGTERM');
      });
    }
    fRemovePath(aBrowser.profile, { recursive: true, force: true, maxRetries: 3 });
  }
});

/* {#t-k7gcdn} */ test('new rows expand in place and keep following rows contiguous', async () => {
  // @proves s-x6ew1e@bcc1514
  // @proves s-ren8by@2e71c3f
  // @proves s-tnxx7b@a8a6668
  // @proves s-zr0q2m@fb1d35b
  await fpxEvaluate(`window.originalOldTop=document.querySelector('[data-legacy-thread-id="old"]').getBoundingClientRect().top`);
  const aInitialGeometry = await fpxEvaluate(`(async () => {
    document.querySelector('#list').insertAdjacentHTML('afterbegin', '<tr class="zA" data-legacy-thread-id="new"><td><a id="new-link" href="#new">New message</a><button aria-label="Archive">Archive</button></td></tr>');
    await Promise.resolve();
    const eRow=document.querySelector('[data-gsl-grow]');
    const eRowBelow=document.querySelector('[data-legacy-thread-id="old"]');
    const aBounds=eRow.getBoundingClientRect();
    const rBelowTop=eRowBelow.getBoundingClientRect().top;
    return {height:aBounds.height, below:rBelowTop-aBounds.bottom, displacement:rBelowTop-window.originalOldTop, insertionTop:aBounds.top, marker:eRow.getAttribute('data-legacy-thread-id')};
  })()`);
  aAssert.equal(aInitialGeometry.height, 1);
  aAssert.equal(aInitialGeometry.below, 0);
  aAssert.equal(aInitialGeometry.displacement, 1);
  aAssert.equal(aInitialGeometry.insertionTop, await fpxEvaluate('window.originalOldTop'));
  aAssert.equal(aInitialGeometry.marker, 'new');
  const vrSampledHeight = await fpxEvaluate(`new Promise(fResolve => { const eRow=document.querySelector('[data-gsl-grow]'); const vrHeight=[]; const fSample=()=>{ vrHeight.push(eRow.getBoundingClientRect().height); if(vrHeight.length<5) requestAnimationFrame(fSample); else fResolve(vrHeight); }; requestAnimationFrame(fSample); })`);
  aAssert.ok(vrSampledHeight[0] < vrSampledHeight[1] && vrSampledHeight[1] < vrSampledHeight[2] && vrSampledHeight[2] < vrSampledHeight[3], JSON.stringify(vrSampledHeight));
  const rFollowingGap = await fpxEvaluate(`(() => { const eRow=document.querySelector('[data-gsl-grow]'); const aBounds=eRow.getBoundingClientRect(); return Math.abs(document.querySelector('[data-legacy-thread-id="old"]').getBoundingClientRect().top-aBounds.bottom); })()`);
  aAssert.ok(rFollowingGap <= 1, `gap was ${rFollowingGap}px`);
});

/* {#t-8ujc79} */ test('a second arrival receives a one-pixel reveal while the first is growing', async () => {
  // @proves s-xtrmtj@77511d0
  const rHeight = await fpxEvaluate(`(async () => {
    document.querySelector('#list').insertAdjacentHTML('afterbegin', '<tr class="zA" data-legacy-thread-id="second"><td><a id="second-link" href="#second">Second</a><button aria-label="Archive">Archive</button></td></tr>');
    await Promise.resolve();
    return document.querySelector('[data-legacy-thread-id="second"]').getBoundingClientRect().height;
  })()`);
  aAssert.equal(rHeight, 1);
});

/* {#t-h3o615} */ test('incoming rows and controls stay unavailable until reveal finishes', async () => {
  // @proves s-j0d3g8@bd758c7
  // @proves s-1xmlrg@dcf1cc6
  // @proves s-7h5ptz@ec0a466
  // @proves s-tt43bu@5837e88
  // @proves s-j9j0o8@60f98b2
  await fpxEvaluate(`window.incomingClicks=0; document.querySelector('[data-legacy-thread-id="second"]').addEventListener('click',()=>window.incomingClicks++);`);
  const aPoint = await fpxEvaluate(`(() => { const eRow=document.querySelector('[data-legacy-thread-id="second"]'); const aBounds=eRow.getBoundingClientRect(); const eHit=document.elementFromPoint(aBounds.left+5,aBounds.top+0.5); return {hidden:getComputedStyle(eRow.cells[0]).visibility==='hidden',blocked:!eRow.contains(eHit),x:aBounds.left+5,y:aBounds.top+0.5}; })()`);
  await fpaCdpCommand('Input.dispatchMouseEvent', { type: 'mousePressed', x: aPoint.x, y: aPoint.y, button: 'left', clickCount: 1 });
  await fpaCdpCommand('Input.dispatchMouseEvent', { type: 'mouseReleased', x: aPoint.x, y: aPoint.y, button: 'left', clickCount: 1 });
  const cClick = await fpxEvaluate('window.incomingClicks');
  const aClickState = { ...aPoint, clicks: cClick };
  aAssert.equal(aClickState.hidden, true);
  aAssert.equal(aClickState.blocked, true);
  aAssert.equal(aClickState.clicks, 0);
});

/* {#t-byj0y7} */ test('hover icon and drag-handle mutations do not restart the reveal', async () => {
  // @proves s-sf2e5o@d35bcd3
  // @proves s-j4aw9v@4f005a2
  await fpxEvaluate(`(() => { const eRow=document.querySelector('[data-legacy-thread-id="old"]'); for(const eControl of [eRow.querySelector('button'),eRow.querySelector('span')]) eControl.addEventListener('mouseenter',()=>{ for(let nMutation=0;nMutation<12;nMutation++){ eControl.classList.toggle('hovered'); eControl.setAttribute('title',String(nMutation)); } }); })()`);
  const vControlLocation = await fpxEvaluate(`['button','span'].map(sSelector=>{const aBounds=document.querySelector('[data-legacy-thread-id="old"] '+sSelector).getBoundingClientRect();return {x:aBounds.left+aBounds.width/2,y:aBounds.top+aBounds.height/2};})`);
  for (const aPoint of vControlLocation) {
    await fpaCdpCommand('Input.dispatchMouseEvent', { type: 'mouseMoved', x: aPoint.x, y: aPoint.y });
  }
  const aObservedState = await fpxEvaluate(`(() => { const eRow=document.querySelector('[data-legacy-thread-id="old"]'); const eGrowingRow=document.querySelector('[data-legacy-thread-id="second"]'); return {buttons:eRow.querySelectorAll('button').length,handle:!!eRow.querySelector('span'),visibility:getComputedStyle(eRow.querySelector('button')).visibility,growMarker:eGrowingRow.getAttribute('data-gsl-grow'),height:eGrowingRow.getBoundingClientRect().height}; })()`);
  aAssert.equal(aObservedState.buttons, 1);
  aAssert.equal(aObservedState.handle, true);
  aAssert.equal(aObservedState.visibility, 'visible');
  aAssert.equal(aObservedState.growMarker, '');
  aAssert.ok(aObservedState.height > 1);
});

/* {#t-avuhrg} */ test('removal fades before closing its gap without an extra movement animation', async () => {
  // @proves s-32y0yq@bfaa691
  // @proves s-muddzb@580fb4e
  const aObservation = await fpxEvaluate(`new Promise(fResolve => { const eRow=document.querySelector('[data-legacy-thread-id="bottom"]'); eRow.remove(); setTimeout(()=>fResolve({exists:!!document.querySelector('[data-gsl-gap]'),opacity:document.querySelector('[data-gsl-visual]')?.style.opacity}),100); })`);
  aAssert.equal(aObservation.exists, true);
  aAssert.ok(Number(aObservation.opacity) < 1);
  await fpDelay(800);
  const bGapRemoved = await fpxEvaluate(`!document.querySelector('[data-gsl-gap]')`);
  aAssert.equal(bGapRemoved, true);
});

/* {#t-pzvfx6} */ test('settings update future animations without changing one already running', async () => {
  // @proves s-8o0xei@d833209
  // @proves s-4qxnzp@ac80d38
  await fpxEvaluate(`chrome.storage.local.set({msGrow:800,msFade:250})`);
  await fpxEvaluate(`document.querySelector('#list').insertAdjacentHTML('afterbegin', '<tr class="zA" data-legacy-thread-id="settings-active"><td>Active settings</td></tr>')`);
  await fpDelay(120);
  await fpxEvaluate(`chrome.storage.local.set({msGrow:100})`);
  await fpDelay(200);
  const bActiveGrowRetained = await fpxEvaluate(`!!document.querySelector('[data-legacy-thread-id="settings-active"][data-gsl-grow]')`);
  aAssert.equal(bActiveGrowRetained, true);
  await fpDelay(600);
  const bActiveGrowFinished = await fpxEvaluate(`!document.querySelector('[data-legacy-thread-id="settings-active"][data-gsl-grow]')`);
  aAssert.equal(bActiveGrowFinished, true);

  await fpxEvaluate(`document.querySelector('#list').insertAdjacentHTML('afterbegin', '<tr class="zA" data-legacy-thread-id="settings-next"><td>Next settings</td></tr>')`);
  await fpDelay(250);
  const bFutureGrowFinished = await fpxEvaluate(`!document.querySelector('[data-legacy-thread-id="settings-next"][data-gsl-grow]')`);
  aAssert.equal(bFutureGrowFinished, true);
});

/* {#t-q2zp3d} */ test('a configured deletion fade survives Gmail redrawing the message list', async () => {
  // @proves s-iu8kcc@668cb8b
  // @proves s-518aou@d207dff
  await fpxEvaluate(`chrome.storage.local.set({msGrow:100,msFade:2000})`);
  await fpxEvaluate(`document.querySelector('#list').insertAdjacentHTML('beforeend', '<tr class="zA" data-legacy-thread-id="fade-duration"><td>Fade duration</td></tr>')`);
  await fpDelay(200);
  await fpxEvaluate(`document.querySelector('[data-legacy-thread-id="fade-duration"]').remove()`);
  await fpDelay(50);
  const rInitialLeft = await fpxEvaluate(`document.querySelector('[data-gsl-visual]').getBoundingClientRect().left`);
  await fpxEvaluate(`(() => { const eOldBody=document.querySelector('#list'); const eNewBody=document.createElement('tbody'); eNewBody.id='list'; eNewBody.style.transform='translateX(24px)'; eNewBody.innerHTML='<tr class="zA"><td>Replacement one</td></tr><tr class="zA"><td>Replacement two</td></tr><tr class="zA"><td>Replacement three</td></tr>'; window.eReplacementBody=eNewBody; eOldBody.remove(); })()`);
  await fpDelay(300);
  const aFadeState = await fpxEvaluate(`(() => { const eVisual=document.querySelector('[data-gsl-visual]'); return {exists:!!eVisual,gap:!!document.querySelector('[data-gsl-gap]'),opacity:Number(eVisual?.style.opacity),left:eVisual?.getBoundingClientRect().left,text:eVisual?.textContent}; })()`);
  aAssert.equal(aFadeState.exists, true);
  aAssert.equal(aFadeState.gap, false);
  aAssert.match(aFadeState.text, /Fade duration/);
  aAssert.ok(aFadeState.opacity > 0.7, `fade opacity was ${aFadeState.opacity}`);
  aAssert.ok(Math.abs(aFadeState.left-rInitialLeft) <= 1, `visual copy shifted horizontally by ${aFadeState.left-rInitialLeft}px`);
  await fpxEvaluate(`([...document.querySelectorAll('table')].find(eTable=>!eTable.closest('[data-gsl-visual]'))).append(window.eReplacementBody)`);
  await fpxEvaluate(`new Promise(fResolve=>{ const rDeadline=performance.now()+1000; const fCheck=()=>{ if(document.querySelector('[data-gsl-gap]')||performance.now()>=rDeadline)fResolve(); else requestAnimationFrame(fCheck); }; fCheck(); })`);
  const aReattachedState = await fpxEvaluate(`(() => { const eList=document.querySelector('#list'); const eRow=eList?.querySelector('tr.zA'); const aRect=eRow?.getBoundingClientRect(); return {visual:!!document.querySelector('[data-gsl-visual]'),gap:!!document.querySelector('[data-gsl-gap]'),parent:eList?.parentElement?.tagName,withinVisual:!!eList?.closest('[data-gsl-visual]'),rows:document.querySelectorAll('tr.zA').length,rowVisible:!!aRect&&aRect.height>0&&getComputedStyle(eRow).visibility==='visible'}; })()`);
  aAssert.ok(aReattachedState.visual&&aReattachedState.gap, JSON.stringify(aReattachedState));
  await fpDelay(1700);
  const bFadeFinished = await fpxEvaluate(`!document.querySelector('[data-gsl-visual]')&&!document.querySelector('[data-gsl-gap]')`);
  aAssert.equal(bFadeFinished, true);
});

/* {#t-2bzkx1} */ test('a message remains visible when Gmail clears its row before removal', async () => {
  // @proves s-iu8kcc@668cb8b
  await fpxEvaluate(`chrome.storage.local.set({msGrow:100,msFade:2000})`);
  await fpxEvaluate(`document.querySelector('#list').insertAdjacentHTML('beforeend', '<tr class="zA" data-legacy-thread-id="blank-before-remove"><td>Blank before remove</td></tr>')`);
  await fpDelay(200);
  await fpxEvaluate(`(() => { const eRow=document.querySelector('[data-legacy-thread-id="blank-before-remove"]'); eRow.innerHTML='<td style="height:60px"></td>'; eRow.style.height='60px'; })()`);
  await fpDelay(300);
  const aFadeState = await fpxEvaluate(`(() => { const eVisual=document.querySelector('[data-gsl-visual]'); return {exists:!!eVisual,text:eVisual?.textContent,opacity:Number(eVisual?.style.opacity)}; })()`);
  aAssert.equal(aFadeState.exists, true);
  aAssert.match(aFadeState.text, /Blank before remove/);
  aAssert.ok(aFadeState.opacity > 0.7, `fade opacity was ${aFadeState.opacity}`);
  await fpDelay(1800);
  const bFadeFinished = await fpxEvaluate(`!document.querySelector('[data-gsl-visual]')`);
  aAssert.equal(bFadeFinished, true);
});

/* {#t-5f7o0f} */ test('a cleared narrow message row redraws every wrapped line', async () => {
  // @proves s-dmfk38@c06a858
  await fpxEvaluate(`chrome.storage.local.set({msGrow:100,msFade:2000})`);
  await fpxEvaluate(`document.head.insertAdjacentHTML('beforeend','<style>.zA .wrapped-content{display:inline-block;width:100px;white-space:normal;font:16px/20px Arial}</style>'); document.querySelector('#list').closest('table').style.cssText='width:180px;table-layout:fixed;border-collapse:collapse;border-spacing:0'; document.querySelector('#list').insertAdjacentHTML('beforeend', '<tr class="zA" data-legacy-thread-id="wrapped-delete" style="height:60px"><td style="width:180px"><span class="wrapped-content">alpha beta gamma delta epsilon zeta</span></td></tr>')`);
  await fpDelay(200);
  const aOriginal = await fpxEvaluate(`(() => { const eSpan=document.querySelector('[data-legacy-thread-id="wrapped-delete"] span'); const aRange=document.createRange(); aRange.selectNodeContents(eSpan.firstChild); return {lines:aRange.getClientRects().length,text:eSpan.textContent,width:eSpan.getBoundingClientRect().width,cssWidth:getComputedStyle(eSpan).width}; })()`);
  aAssert.equal(aOriginal.lines,3, `fixture should wrap to three lines: ${aOriginal.lines}`);
  await fpxEvaluate(`document.querySelector('[data-legacy-thread-id="wrapped-delete"]').innerHTML='<td style="height:60px"></td>'`);
  await fpDelay(50);
  const aRedrawn = await fpxEvaluate(`(() => { const eVisual=[...document.querySelectorAll('[data-gsl-visual]')].find(eCandidate=>eCandidate.textContent.includes('alpha beta')); const eSpan=eVisual?.querySelector('span'); const aRange=eSpan&&document.createRange(); if(aRange)aRange.selectNodeContents(eSpan.firstChild); return {exists:!!eVisual,text:eSpan?.textContent,lines:aRange?.getClientRects().length,width:eSpan?.getBoundingClientRect().width,cssWidth:eSpan&&getComputedStyle(eSpan).width,visualWidth:eVisual?.getBoundingClientRect().width}; })()`);
  aAssert.equal(aRedrawn.exists,true);
  aAssert.equal(aRedrawn.text,aOriginal.text);
  aAssert.equal(aRedrawn.lines,aOriginal.lines, `redrawn metrics ${JSON.stringify(aRedrawn)} should match original ${JSON.stringify(aOriginal)}`);
  await fpDelay(2000);
});

/* {#t-zf5deb} */ test('Gmail can finish Delete with a delayed synthetic follow-up while other clicks stay blocked', async () => {
  // @proves s-o97zrq@341e64f
  // @proves s-awo5xy@e614c6a
  const aPoint = await fpxEvaluate(`(async () => {
    await chrome.storage.local.set({msFade:250});
    const eTable = document.createElement('table');
    eTable.id = 'follow-up-table';
    eTable.style.cssText = 'position:fixed;top:30px;right:30px;z-index:9999;width:210px';
    eTable.innerHTML = '<tbody><tr data-legacy-thread-id="follow-up-thread" style="display:block;height:60px;min-height:32px"><td><button aria-label="Delete">Delete</button><button aria-label="Archive">Archive</button></td></tr></tbody>';
    document.body.append(eTable);
    const [eDelete,eArchive] = eTable.querySelectorAll('button');
    const aCalls = window.followUpCalls = {synthetic:0,trusted:0,archive:0};
    eArchive.addEventListener('click', () => aCalls.archive++);
    document.documentElement.addEventListener('click', eEvent => {
      if (eEvent.target !== eDelete) return;
      if (eEvent.isTrusted) {
        aCalls.trusted++;
        return;
      }
      if (++aCalls.synthetic === 1) {
        eArchive.click();
        setTimeout(() => {
          eDelete.click();
          eDelete.click();
          if (aCalls.synthetic >= 2) eTable.remove();
        }, 295);
      }
    }, {capture:true,signal:(window.followUpListeners = new AbortController()).signal});
    const aBounds = eDelete.getBoundingClientRect();
    return {x:aBounds.left+aBounds.width/2,y:aBounds.top+aBounds.height/2};
  })()`);
  const fpaClick = async () => {
    await fpaCdpCommand('Input.dispatchMouseEvent',{type:'mousePressed',...aPoint,button:'left',clickCount:1});
    await fpaCdpCommand('Input.dispatchMouseEvent',{type:'mouseReleased',...aPoint,button:'left',clickCount:1});
  };
  try {
    await fpaClick();
    aAssert.deepEqual(await fpxEvaluate('window.followUpCalls'),{synthetic:0,trusted:0,archive:0});
    await fpxEvaluate(`new Promise((fResolve,fReject) => {
      const nDeadline = performance.now()+1000;
      function fCheck() {
        if(window.followUpCalls.synthetic===1) fResolve();
        else if(performance.now()>nDeadline) fReject(new Error('First replay did not arrive'));
        else setTimeout(fCheck,10);
      }
      fCheck();
    })`);
    await fpaClick();
    await fpDelay(370);
    aAssert.deepEqual(await fpxEvaluate(`({
      calls:window.followUpCalls,row:!!document.querySelector('#follow-up-table'),
    })`),{calls:{synthetic:2,trusted:0,archive:0},row:false});
  } finally {
    await fpxEvaluate(`window.followUpListeners.abort(); document.querySelector('#follow-up-table')?.remove()`);
  }
});

/* {#t-lypioi} */ test('a delegated HTML click on a tooltip list item waits for row rollup', async () => {
  // @proves s-lis5fp@9d15a44
  await fpxEvaluate(`chrome.storage.local.set({msGrow:100,msFade:600})`);
  await fpxEvaluate(`document.querySelector('#list').insertAdjacentHTML('beforeend', '<tr data-legacy-thread-id="delegated-delete" style="height:60px"><td><ul style="list-style:none;margin:0;padding:0"><li class="bqX brq pW" data-tooltip="Delete" style="height:40px;line-height:40px">Delete</li></ul></td></tr><tr class="zA" data-legacy-thread-id="delegated-following"><td>Following row</td></tr>')`);
  await fpDelay(200);
  await fpxEvaluate(`(() => { const eRow=document.querySelector('[data-legacy-thread-id="delegated-delete"]'); window.delegatedActionCalls=0; document.documentElement.addEventListener('click',e=>{if(e.target.closest('li[data-tooltip="Delete"]')){window.delegatedActionCalls++;eRow.remove()}},true); })()`);
  const aPoint = await fpxEvaluate(`(() => { const aRect=document.querySelector('[data-legacy-thread-id="delegated-delete"] [data-tooltip="Delete"]').getBoundingClientRect(); return {x:aRect.left+aRect.width/2,y:aRect.top+aRect.height/2}; })()`);
  await fpaCdpCommand('Input.dispatchMouseEvent',{type:'mouseMoved',x:aPoint.x,y:aPoint.y});
  await fpaCdpCommand('Input.dispatchMouseEvent',{type:'mousePressed',x:aPoint.x,y:aPoint.y,button:'left',clickCount:1});
  await fpaCdpCommand('Input.dispatchMouseEvent',{type:'mouseReleased',x:aPoint.x,y:aPoint.y,button:'left',clickCount:1});
  await fpDelay(100);
  const aDuring = await fpxEvaluate(`(() => { const eRow=document.querySelector('[data-legacy-thread-id="delegated-delete"]'); const aBounds=eRow?.getBoundingClientRect(); return {calls:window.delegatedActionCalls,row:!!eRow,height:aBounds?.height,text:eRow?.textContent,following:!!document.querySelector('[data-legacy-thread-id="delegated-following"]'),visual:!!document.querySelector('[data-gsl-visual]')}; })()`);
  aAssert.equal(aDuring.calls,0);
  aAssert.equal(aDuring.row,true);
  aAssert.equal(aDuring.text,'Delete');
  aAssert.equal(aDuring.following,true);
  aAssert.equal(aDuring.visual,false,'direct rollup should not create a duplicate visual row');
  aAssert.ok(aDuring.height>0&&aDuring.height<60,`rollup row height was ${aDuring.height}`);
  await fpDelay(600);
  const aAfter = await fpxEvaluate(`({calls:window.delegatedActionCalls,row:!!document.querySelector('[data-legacy-thread-id="delegated-delete"]'),following:!!document.querySelector('[data-legacy-thread-id="delegated-following"]')})`);
  aAssert.deepEqual(aAfter,{calls:1,row:false,following:true});
});

/* {#t-qsk5g7} */ test('a replacement Delete control on the same thread receives one replay', async () => {
  // @proves s-iqlu26@6c9ce0b
  const aInitial = await fpxEvaluate(`(async () => {
    await chrome.storage.local.set({msFade:300});
    const eTable = document.createElement('table');
    eTable.innerHTML = '<tbody><tr style="height:60px"><td><span class="bog"><span data-legacy-thread-id="replacement-thread">Original message</span></span><ul><li data-tooltip="Delete">Delete</li></ul></td></tr></tbody>';
    document.body.append(eTable);
    const eOld = eTable.querySelector('li');
    const eNew = eOld.cloneNode(true);
    window.replacementClicks = {original:0, replacement:0};
    eOld.addEventListener('click', () => window.replacementClicks.original++);
    document.documentElement.addEventListener('click', eEvent => {
      if (eEvent.target === eNew) {
        window.replacementClicks.replacement++;
        eTable.remove();
      }
    }, true);
    eOld.click();
    eOld.replaceWith(eNew);
    return {...window.replacementClicks, rolling:eNew.closest('tr').hasAttribute('data-gsl-rollup')};
  })()`);
  aAssert.deepEqual(aInitial, {original:0,replacement:0,rolling:true});
  await fpDelay(450);
  aAssert.deepEqual(await fpxEvaluate('window.replacementClicks'), {original:0,replacement:1});
});

/* {#t-gudedf} */ test('a recycled message row and ambiguous replacement controls cancel the pending deletion', async () => {
  // @proves s-fw902p@b80bf71
  const aInitial = await fpxEvaluate(`(async () => {
    await chrome.storage.local.set({msFade:300});
    const eTable = document.createElement('table');
    eTable.id='replay-safety';
    eTable.innerHTML = '<tbody><tr style="height:60px"><td><button aria-label="Delete">Delete</button><span data-legacy-thread-id="before">Before</span></td></tr><tr style="height:60px" data-legacy-thread-id="ambiguous"><td><button aria-label="Delete">Delete</button></td></tr></tbody>';
    document.body.append(eTable);
    window.unsafeReplayCalls = 0;
    const [eRecycled,eAmbiguous] = eTable.querySelectorAll('button');
    const fAction = () => window.unsafeReplayCalls++;
    eRecycled.addEventListener('click',fAction);
    eAmbiguous.addEventListener('click',fAction);
    eRecycled.click();
    eAmbiguous.click();
    eTable.querySelector('span').outerHTML='<span data-legacy-thread-id="after">After</span>';
    const vReplacement = Array.from({length:2},() => eAmbiguous.cloneNode(true));
    vReplacement.forEach(eControl => eControl.addEventListener('click',fAction));
    eAmbiguous.replaceWith(...vReplacement);
    return eTable.querySelectorAll('[data-gsl-rollup]').length;
  })()`);
  aAssert.equal(aInitial,2);
  await fpDelay(450);
  const aRestored = await fpxEvaluate(`(() => {
    const eTable = document.querySelector('#replay-safety');
    const aState = {
      calls:window.unsafeReplayCalls,
      heights:[...eTable.rows].map(eRow=>eRow.getBoundingClientRect().height),
      rolling:eTable.querySelectorAll('[data-gsl-rollup]').length,
    };
    eTable.remove();
    return aState;
  })()`);
  aAssert.deepEqual(aRestored,{calls:0,heights:[60,60],rolling:0});
});

/* {#t-a3ntqz} */ test('content-script capture blocks Gmail delegated clicks across Chrome isolated worlds', async () => {
  // @proves s-4kdf1s@3494ec5
  // @proves s-lis5fp@9d15a44
  // @proves s-drmg3l@6d76175
  const sFrameHtml = `<!doctype html><html><head><style>${sExtensionStyles}html,body{margin:0}table{width:500px;border-collapse:collapse}td{padding:0}.bqY{list-style:none;margin:0;padding:0}.bqX{display:block;height:40px;line-height:40px}</style></head><body><table><tbody id="list"><tr class="zA zE s00Hgd" data-legacy-thread-id="isolated-delete" style="height:60px"><td class="bq4 xY"><ul class="bqY"><li class="bqX bru" data-tooltip="Delete" jsaction="zM6fo">Delete</li></ul></td></tr><tr class="zA" data-legacy-thread-id="isolated-following"><td>Following row</td></tr></tbody></table></body></html>`;
  await fpxEvaluate(`(() => { const eFrame=document.createElement('iframe'); eFrame.id='isolated-world-test'; eFrame.style.cssText='position:fixed;inset:0;width:800px;height:600px;border:0;z-index:99999'; eFrame.srcdoc=${JSON.stringify(sFrameHtml)}; document.body.append(eFrame); })()`);
  await fpDelay(150);
  const aFrameTree = await fpaCdpCommand('Page.getFrameTree');
  const aChildFrame = aFrameTree.frameTree.childFrames?.[0]?.frame;
  aAssert.ok(aChildFrame?.id,'iframe frame was not created');
  const nPageContextId = aExecutionContextByFrame.get(aChildFrame.id);
  aAssert.ok(nPageContextId,'iframe page context was not observed');
  const aIsolatedWorld = await fpaCdpCommand('Page.createIsolatedWorld',{
    frameId:aChildFrame.id,worldName:'gfs-content-script-test',
  });
  const nContentContextId = aIsolatedWorld.executionContextId;
  await fpxEvaluateInContext(`(() => { const eRow=document.querySelector('[data-legacy-thread-id="isolated-delete"]'); window.isolatedActionCalls=0; document.documentElement.addEventListener('click',e=>{if(e.target.closest('li[data-tooltip="Delete"]')){window.isolatedActionCalls++;eRow.remove()}},true); })()`,nPageContextId);
  await fpxEvaluateInContext(`Object.defineProperty(globalThis,'chrome',{configurable:true,value:{storage:{local:{get:async()=>({msGrow:100,msFade:600}),set:async()=>{}},onChanged:{addListener:()=>{}}}}}); eval(${JSON.stringify(sExtensionSettings)}); eval(${JSON.stringify(sExtensionSource)});`,nContentContextId);
  await fpxEvaluateInContext(`(() => { const eRow=document.querySelector('[data-legacy-thread-id="isolated-delete"]'); window.isolatedHoverMutations=0; eRow.addEventListener('mouseout',e=>{if(!eRow.contains(e.relatedTarget)){window.isolatedHoverMutations++;eRow.style.setProperty('--gsl-height','0px');const eRefresh=document.createElement('span');eRefresh.dataset.gmailHoverRefresh='';eRow.append(eRefresh)}}); })()`,nPageContextId);
  await fpDelay(100);
  const aPoint = await fpxEvaluateInContext(`(() => { const aRect=document.querySelector('[data-legacy-thread-id="isolated-delete"] [data-tooltip="Delete"]').getBoundingClientRect(); return {x:aRect.left+aRect.width/2,y:aRect.top+aRect.height/2}; })()`,nPageContextId);
  await fpaCdpCommand('Input.dispatchMouseEvent',{type:'mouseMoved',x:aPoint.x,y:aPoint.y});
  await fpaCdpCommand('Input.dispatchMouseEvent',{type:'mousePressed',x:aPoint.x,y:aPoint.y,button:'left',clickCount:1});
  await fpaCdpCommand('Input.dispatchMouseEvent',{type:'mouseReleased',x:aPoint.x,y:aPoint.y,button:'left',clickCount:1});
  await fpxEvaluateInContext(`(() => { const eRow=document.querySelector('[data-legacy-thread-id="isolated-delete"]'); eRow.dispatchEvent(new MouseEvent('mouseout',{bubbles:true,relatedTarget:document.body})); })()`,nPageContextId);
  await fpDelay(100);
  const aDuring = await fpxEvaluateInContext(`(() => { const eRow=document.querySelector('[data-legacy-thread-id="isolated-delete"]'); return {calls:window.isolatedActionCalls,row:!!eRow,height:eRow?.getBoundingClientRect().height,following:!!document.querySelector('[data-legacy-thread-id="isolated-following"]'),hoverMutations:window.isolatedHoverMutations,visuals:document.querySelectorAll('[data-gsl-visual]').length,rows:document.querySelectorAll('#list > tr').length}; })()`,nPageContextId);
  aAssert.equal(aDuring.calls,0,'page-world delegated handler ran on the original click');
  aAssert.equal(aDuring.row,true,'the original row should remain until rollup completes');
  aAssert.ok(aDuring.height>0&&aDuring.height<60,`isolated-world row height was ${aDuring.height}`);
  aAssert.equal(aDuring.following,true);
  aAssert.ok(aDuring.hoverMutations>0,'shrinking the row should trigger Gmail-like hover markup changes');
  aAssert.equal(aDuring.visuals,0,'an active rollup must not be mistaken for a separate removed row');
  aAssert.equal(aDuring.rows,2,'the hover mutation must not create a duplicate list row');
  await fpDelay(650);
  const aAfter = await fpxEvaluateInContext(`({calls:window.isolatedActionCalls,row:!!document.querySelector('[data-legacy-thread-id="isolated-delete"]'),following:!!document.querySelector('[data-legacy-thread-id="isolated-following"]')})`,nPageContextId);
  aAssert.deepEqual(aAfter,{calls:1,row:false,following:true});
  await fpxEvaluate(`document.querySelector('#isolated-world-test')?.remove()`);
});

/* {#t-atcno8} */ test('row removal rolls up in place before acting without removing following rows', async () => {
  // @proves s-4kdf1s@3494ec5
  // @proves s-drmg3l@6d76175
  // @proves s-h7wjt5@82c1233
  await fpxEvaluate(`chrome.storage.local.set({msGrow:100,msFade:600})`);
  await fpxEvaluate(`document.querySelector('#list').insertAdjacentHTML('beforeend', '<tr class="zA" data-legacy-thread-id="rollup-delete" style="height:60px"><td style="width:260px">Rollup delete</td><td style="width:120px">Later column</td><td><button aria-label="Delete">Delete</button></td></tr><tr class="zA" data-legacy-thread-id="rollup-following-two"><td>Following two</td><td>Column two</td><td>More two</td></tr><tr class="zA" data-legacy-thread-id="rollup-following-three"><td>Following three</td><td>Column three</td><td>More three</td></tr>')`);
  await fpDelay(200);
  await fpxEvaluate(`(() => { const eRow=document.querySelector('[data-legacy-thread-id="rollup-delete"]'); window.rollupActionCalls=0; window.rollupHoverLeaves=0; window.rollupStarCells=0; eRow.addEventListener('mouseout',e=>{if(!eRow.contains(e.relatedTarget)){window.rollupHoverLeaves++;const eStarCell=document.createElement('td');eStarCell.textContent='☆';eStarCell.dataset.insertedStar='';eRow.insertBefore(eStarCell,eRow.cells[1]);window.rollupStarCells++}}); window.addEventListener('click',e=>{if(e.target.closest('[data-legacy-thread-id="rollup-delete"] button')){window.rollupActionCalls++;eRow.remove()}},true); })()`);
  const aBefore = await fpxEvaluate(`(() => { const eRow=document.querySelector('[data-legacy-thread-id="rollup-delete"]'); const aRect=eRow.getBoundingClientRect(); const aCells=[...eRow.cells].map(eCell=>{const aCellRect=eCell.getBoundingClientRect();const aStyle=getComputedStyle(eCell);return {left:aCellRect.left,width:aCellRect.width,paddingTop:aStyle.paddingTop,paddingBottom:aStyle.paddingBottom,borderTopWidth:aStyle.borderTopWidth,borderBottomWidth:aStyle.borderBottomWidth}}); const aButtonRect=eRow.querySelector('button').getBoundingClientRect(); return {x:aButtonRect.left+aButtonRect.width/2,y:aButtonRect.top+aButtonRect.height/2,height:aRect.height,bounds:{left:aRect.left,top:aRect.top,right:aRect.right,bottom:aRect.bottom},cells:aCells,secondTop:document.querySelector('[data-legacy-thread-id="rollup-following-two"]').getBoundingClientRect().top,thirdTop:document.querySelector('[data-legacy-thread-id="rollup-following-three"]').getBoundingClientRect().top}; })()`);
  await fpaCdpCommand('Input.dispatchMouseEvent',{type:'mouseMoved',x:aBefore.x,y:aBefore.y});
  await fpaCdpCommand('Input.dispatchMouseEvent',{type:'mousePressed',x:aBefore.x,y:aBefore.y,button:'left',clickCount:1});
  await fpaCdpCommand('Input.dispatchMouseEvent',{type:'mouseReleased',x:aBefore.x,y:aBefore.y,button:'left',clickCount:1});
  await fpDelay(100);
  const aDuring = await fpxEvaluate(`(() => { const eRow=document.querySelector('[data-legacy-thread-id="rollup-delete"]'); const aRect=eRow?.getBoundingClientRect(); const eVisual=[...document.querySelectorAll('[data-gsl-visual]')].find(eCandidate=>eCandidate.textContent.includes('Rollup delete')); const eButton=eRow?.querySelector('button'); const aHit=document.elementFromPoint(${aBefore.x},${aBefore.y}); return {calls:window.rollupActionCalls,row:!!eRow,height:aRect?.height,left:aRect?.left,rowText:eRow?.textContent,button:!!eButton,buttonVisibility:eButton&&getComputedStyle(eButton).visibility,visual:!!eVisual,hoverLeaves:window.rollupHoverLeaves,starCells:window.rollupStarCells,pointerEvents:eRow&&getComputedStyle(eRow).pointerEvents,overflow:eRow&&getComputedStyle(eRow).overflow,hitInRow:eRow?.contains(aHit),cellCount:eRow?.cells.length,second:!!document.querySelector('[data-legacy-thread-id="rollup-following-two"]'),third:!!document.querySelector('[data-legacy-thread-id="rollup-following-three"]'),secondTop:document.querySelector('[data-legacy-thread-id="rollup-following-two"]')?.getBoundingClientRect().top,thirdTop:document.querySelector('[data-legacy-thread-id="rollup-following-three"]')?.getBoundingClientRect().top,cells:[...(eRow?.cells||[])].map(eCell=>{const aCellRect=eCell.getBoundingClientRect();const aStyle=getComputedStyle(eCell);return {left:aCellRect.left,width:aCellRect.width,paddingTop:aStyle.paddingTop,paddingBottom:aStyle.paddingBottom,borderTopWidth:aStyle.borderTopWidth,borderBottomWidth:aStyle.borderBottomWidth}})}; })()`);
  aAssert.equal(aDuring.calls,0);
  aAssert.equal(aDuring.row,true);
  aAssert.ok(aDuring.height>0&&aDuring.height<aBefore.height, `row height was ${aDuring.height}, initial height was ${aBefore.height}`);
  aAssert.ok(aDuring.rowText.includes('Rollup delete'));
  aAssert.equal(aDuring.button,true);
  aAssert.equal(aDuring.buttonVisibility,'visible');
  aAssert.equal(aDuring.visual,false,'rollup must not create a duplicate visual row');
  aAssert.equal(aDuring.pointerEvents,'auto');
  aAssert.equal(aDuring.overflow,'hidden');
  aAssert.equal(aDuring.hitInRow,true);
  aAssert.equal(aDuring.hoverLeaves,0);
  aAssert.equal(aDuring.starCells,0);
  aAssert.equal(aDuring.cellCount,3);
  aAssert.equal(aDuring.left,aBefore.bounds.left);
  aAssert.ok(Math.abs((aBefore.secondTop-aDuring.secondTop)-(aBefore.height-aDuring.height))<=2,'the following row should move up by the height removed from the target row');
  aAssert.ok(Math.abs((aBefore.thirdTop-aDuring.thirdTop)-(aBefore.height-aDuring.height))<=2,'the third row should move up with the second row');
  aAssert.equal(aDuring.second,true);
  aAssert.equal(aDuring.third,true);
  aAssert.deepEqual(aDuring.cells,aBefore.cells);
  await fpDelay(650);
  const aAfter = await fpxEvaluate(`({calls:window.rollupActionCalls,row:!!document.querySelector('[data-legacy-thread-id="rollup-delete"]'),second:!!document.querySelector('[data-legacy-thread-id="rollup-following-two"]'),third:!!document.querySelector('[data-legacy-thread-id="rollup-following-three"]')})`);
  aAssert.deepEqual(aAfter,{calls:1,row:false,second:true,third:true});
});

/* {#t-tbvaqf} */ test('a 68px padded Gmail row stays at 68px when rollup starts', async () => {
  // @proves s-s5moyq@4d6c288
  const aInitial = await fpxEvaluate(`(async () => {
    await chrome.storage.local.set({msFade:600});
    const eTable = document.createElement('table');
    eTable.innerHTML = '<tbody><tr style="display:block;box-sizing:content-box;height:60px;padding:4px 0"><td><button aria-label="Delete">Delete</button></td></tr></tbody>';
    document.body.append(eTable);
    const eRow = eTable.querySelector('tr');
    const eButton = eRow.querySelector('button');
    window.paddedActionCalls = 0;
    eButton.addEventListener('click', () => { window.paddedActionCalls++; eTable.remove(); });
    const before = eRow.getBoundingClientRect().height;
    eButton.click();
    return {before, after:eRow.getBoundingClientRect().height, calls:window.paddedActionCalls};
  })()`);
  aAssert.deepEqual(aInitial, {before:68,after:68,calls:0});
  await fpDelay(250);
  const rDuring = await fpxEvaluate(`document.querySelector('tr[data-gsl-rollup]').getBoundingClientRect().height`);
  aAssert.ok(rDuring > 0 && rDuring < 68);
  await fpDelay(450);
  aAssert.equal(await fpxEvaluate('window.paddedActionCalls'), 1);
});

/* {#t-9rz5ed} */ test('an incompatible rollup fades the original row before handing Delete to Gmail', async () => {
  // @proves s-z7ztxy@69bcec4
  const aInitial = await fpxEvaluate(`(async () => {
    await chrome.storage.local.set({msFade:600});
    const eTable = document.createElement('table');
    eTable.innerHTML = '<tbody><tr id="fixed-height-delete" style="display:block;height:68px"><td><button aria-label="Delete">Delete</button></td></tr></tbody>';
    document.body.append(eTable);
    const eStyle = document.createElement('style');
    eStyle.textContent = '#fixed-height-delete[data-gsl-rollup]:not([data-gsl-rollup="fade"]) { min-height: 76px; }';
    document.head.append(eStyle);
    const eRow = eTable.querySelector('tr');
    const eButton = eRow.querySelector('button');
    window.fixedHeightActionCalls = 0;
    eButton.addEventListener('click', () => {
      window.fixedHeightActionCalls++;
      eTable.remove();
      eStyle.remove();
    });
    eButton.click();
    return {height:eRow.getBoundingClientRect().height, calls:window.fixedHeightActionCalls};
  })()`);
  aAssert.deepEqual(aInitial, {height:68,calls:0});
  await fpDelay(250);
  const aDuring = await fpxEvaluate(`(() => {
    const eRow = document.getElementById('fixed-height-delete');
    return {
      height:eRow.getBoundingClientRect().height,
      opacity:Number(getComputedStyle(eRow).opacity),
      copies:document.querySelectorAll('[data-gsl-visual]').length,
      calls:window.fixedHeightActionCalls,
    };
  })()`);
  aAssert.equal(aDuring.height, 68);
  aAssert.ok(aDuring.opacity > 0 && aDuring.opacity < 1);
  aAssert.equal(aDuring.copies, 0);
  aAssert.equal(aDuring.calls, 0);
  await fpDelay(450);
  aAssert.equal(await fpxEvaluate('window.fixedHeightActionCalls'), 1);
});

/* {#t-8t69o4} */ test('the store icon has centered artwork and transparent padding', async () => {
  // @proves s-kuhhif@c54bf7d
  const sIcon = fsReadFile(fsJoin(sProjectRoot, 'icons', 'icon128.png')).toString('base64');
  const aBounds = await fpxEvaluate(`(async () => {
    const eImage = new Image();
    eImage.src = 'data:image/png;base64,${sIcon}';
    await eImage.decode();
    const eCanvas = document.createElement('canvas');
    eCanvas.width = eCanvas.height = 128;
    const aContext = eCanvas.getContext('2d');
    aContext.drawImage(eImage, 0, 0);
    const aPixels = aContext.getImageData(0, 0, 128, 128).data;
    let left = 128, top = 128, right = -1, bottom = -1;
    for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
      if (aPixels[(y * 128 + x) * 4 + 3] < 64) continue;
      left = Math.min(left, x);
      top = Math.min(top, y);
      right = Math.max(right, x);
      bottom = Math.max(bottom, y);
    }
    return {left, top, right, bottom};
  })()`);
  const {left, top, right, bottom} = aBounds;
  aAssert.ok(left >= 15 && top >= 15 && right <= 112 && bottom <= 112, JSON.stringify(aBounds));
  aAssert.ok(right - left >= 90 && bottom - top >= 90);
  aAssert.ok(Math.abs(left + right - 127) <= 2 && Math.abs(top + bottom - 127) <= 2);
});
