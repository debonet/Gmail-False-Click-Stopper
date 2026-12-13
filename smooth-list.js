/* Gmail False Click Stopper 1.1.23 */
(() => {
  'use strict';
  // @implements s-x6ew1e@bcc1514
  // @implements s-ren8by@2e71c3f
  // @implements s-tnxx7b@a8a6668
  // @implements s-zr0q2m@fb1d35b
  // @implements s-j0d3g8@bd758c7
  // @implements s-1xmlrg@dcf1cc6
  // @implements s-7h5ptz@ec0a466
  // @implements s-tt43bu@5837e88
  // @implements s-j9j0o8@60f98b2
  // @implements s-32y0yq@bfaa691
  // @implements s-muddzb@580fb4e
  // @implements s-8o0xei@d833209
  // @implements s-4qxnzp@ac80d38
  // @tested-by #t-k7gcdn
  // @tested-by #t-h3o615
  // @tested-by #t-avuhrg
  // @tested-by #t-pzvfx6
  const sRowSelector = 'tr.zA', sGrowAttribute = 'data-gsl-grow';
  const sGapAttribute = 'data-gsl-gap', sVisualAttribute = 'data-gsl-visual';
  const sRollupAttribute = 'data-gsl-rollup';
  let msGrow = 700, msFade = 250;
  let nSettingsRevision = 0;
  const cChangeLimit = 12;
  const vsThreadIdAttribute = [
    'data-legacy-thread-id', 'data-thread-perm-id', 'data-thread-id',
  ];
  const sThreadKeySelector = vsThreadIdAttribute
    .map(sAttribute => `[${sAttribute}]`).join(',');
  const aIdentityMemory = new WeakMap();
  const aGrowingRow = new Map(), setGap = new Set(), setRemovalRollup = new Set();
  const aRemovalRollupByRow = new WeakMap(), setReplayedAction = new WeakSet();
  const setCompletedRollupRow = new WeakSet();
  let vPreviousMessageEntry = [];
  let sRoute = location.pathname + location.hash, idAnimationFrame = 0;
  let bInitialized = false;
  let bDebug = false, eDebugPanel, nDebugSequence = 0, nDebugRow = 0;
  let eDebugPressedRow, msDebugPress = 0, eDebugPressMarker, idDebugPressTimer;
  const aDebugRowNumber = new WeakMap(), vsDebugLine = [];
  const sActionSelector = 'button,[role="button"],li[data-tooltip]';
  const sDebugPanelAttribute = 'data-gsl-debug-panel';
  const sDebugPressAttribute = 'data-gsl-debug-press';
  const aSettingsApi = globalThis.GmailFalseClickSettings;
  fSetDebug(aSettingsApi?.aDefaults.bDebug ?? false);
  if (aSettingsApi && globalThis.chrome?.storage?.onChanged) {
    const nInitialRevision = nSettingsRevision;
    aSettingsApi.fpaLoad().then(aSettings => {
      if (nInitialRevision === nSettingsRevision) {
        msGrow = aSettings.msGrow;
        msFade = aSettings.msFade;
        fSetDebug(aSettings.bDebug);
      }
    }).catch(() => {});
    chrome.storage.onChanged.addListener((aChanges, sArea) => {
      if (sArea !== 'local') return;
      nSettingsRevision++;
      const aSettings = aSettingsApi.faNormalize({
        msGrow: aChanges.msGrow?.newValue ?? msGrow,
        msFade: aChanges.msFade?.newValue ?? msFade,
        bDebug: aChanges.bDebug ? aChanges.bDebug.newValue : bDebug,
      });
      msGrow = aSettings.msGrow;
      msFade = aSettings.msFade;
      fSetDebug(aSettings.bDebug);
    });
  }
  // @implements s-dg1k3o@938acff
  // @implements s-uo4xxi@4b4077a
  // @tested-by #t-rill6l
  // @tested-by #t-81uy3s
  function fDebug(sMessage, eRow) {
    if (!bDebug) return;
    if (eRow && !aDebugRowNumber.has(eRow)) {
      aDebugRowNumber.set(eRow, ++nDebugRow);
    }
    const sRow = eRow ? `R${aDebugRowNumber.get(eRow)} ` : '';
    const sLine = `#${++nDebugSequence} ${Math.round(performance.now())}ms ${sRow}${sMessage}`;
    console.info('[GFS]', sLine);
    vsDebugLine.push(sLine);
    if (vsDebugLine.length > 8) vsDebugLine.shift();
    if (!document.body) return;
    document.documentElement.setAttribute('data-gsl-debug', '');
    if (!eDebugPanel?.isConnected) {
      eDebugPanel = document.createElement('div');
      eDebugPanel.setAttribute(sDebugPanelAttribute, '');
      eDebugPanel.setAttribute('aria-hidden', 'true');
      document.body.append(eDebugPanel);
    }
    eDebugPanel.textContent = ['GFS 1.1.23 · Diagnostics active',
      'Red: press · Cyan: rollup · Magenta: copy · Amber: reveal',
      ...vsDebugLine].join('\n');
  }
  // @implements s-rvgmdq@38df55c
  // @tested-by #t-81uy3s
  function fSetDebug(bEnabled) {
    if (bEnabled === bDebug) return;
    bDebug = bEnabled;
    document.documentElement?.toggleAttribute('data-gsl-debug', bDebug);
    if (bDebug) {
      fDebug('Visual diagnostics enabled');
    } else {
      eDebugPanel?.remove();
      eDebugPressMarker?.remove();
      clearTimeout(idDebugPressTimer);
      vsDebugLine.length = 0;
      eDebugPressedRow = undefined;
    }
  }
  function fsActionLabel(eAction) {
    return ['aria-label', 'data-tooltip', 'title']
      .map(sAttribute => eAction.getAttribute(sAttribute)).filter(Boolean).join(' ');
  }
  // @implements s-wbv3ds@b60f0e1
  // @tested-by #t-rill6l
  function fDebugMarkPress(aEvent, eRow) {
    if (!document.body) return;
    const aBounds = eRow?.getBoundingClientRect();
    const bUseRow = aBounds?.width > 0 && aBounds?.height > 0;
    eDebugPressMarker?.remove();
    clearTimeout(idDebugPressTimer);
    eDebugPressMarker = document.createElement('div');
    eDebugPressMarker.setAttribute(sDebugPressAttribute, '');
    eDebugPressMarker.setAttribute('aria-hidden', 'true');
    Object.assign(eDebugPressMarker.style, {
      left: `${bUseRow ? aBounds.left : aEvent.clientX - 12}px`,
      top: `${bUseRow ? aBounds.top : aEvent.clientY - 12}px`,
      width: `${bUseRow ? aBounds.width : 24}px`,
      height: `${bUseRow ? aBounds.height : 24}px`,
    });
    document.body.append(eDebugPressMarker);
    idDebugPressTimer = setTimeout(() => eDebugPressMarker.remove(), 4000);
  }
  function fDebugInput(aEvent) {
    if (!bDebug) return;
    const eTarget = aEvent.target?.nodeType === 1 ? aEvent.target : null;
    const eAction = eTarget?.closest(sActionSelector);
    const eRow = eAction?.closest('tr') || eTarget?.closest(sRowSelector);
    if (aEvent.type === 'pointerdown') {
      fDebugMarkPress(aEvent, eRow);
      eDebugPressedRow = eRow;
      msDebugPress = performance.now();
    }
    if (!eRow || fbExtensionOwned(eRow)) {
      if (eDebugPressedRow && performance.now() - msDebugPress < 2500) {
        fDebug(`${aEvent.type}: target outside message row`, eDebugPressedRow);
      } else if (aEvent.type === 'pointerdown' || aEvent.type === 'click') {
        fDebug(`${aEvent.type}: outside message row`);
      }
      return;
    }
    const sKnownAction = eAction && fsActionLabel(eAction).match(/\b(archive|delete|trash)\b/i);
    const sTarget = sKnownAction ? sKnownAction[0].toLowerCase() : 'other row target';
    fDebug(`${aEvent.type}: ${sTarget} (${aEvent.isTrusted ? 'browser' : 'synthetic'})`, eRow);
  }
  const fsPixel = rPixel => `${rPixel}px`;
  const fApplyStyle = (eElement, aStyle) => Object.assign(eElement.style, aStyle);
  const faBounds = eElement => eElement.getBoundingClientRect();
  const fbExtensionOwned = eNode => eNode?.nodeType === 1
    && !!eNode.closest(`[${sGapAttribute}],[${sVisualAttribute}],[${sDebugPanelAttribute}],[${sDebugPressAttribute}]`);
  const fbMessageRow = eNode => eNode?.nodeType === 1
    && eNode.matches(sRowSelector) && !fbExtensionOwned(eNode);
  const fbVisible = eRow => {
    const aBounds = faBounds(eRow);
    return aBounds.width > 0 && aBounds.height > 0
      && getComputedStyle(eRow).visibility === 'visible';
  };
  // @implements s-drmg3l@6d76175
  // @tested-by #t-a3ntqz
  function fbTrackedRemovalRow(eRow) {
    return fbVisible(eRow)||aRemovalRollupByRow.has(eRow);
  }
  function faCanonicalIdentity(eRow) {
    // Prefer actual subject/sender thread markers, never newly inserted hover controls.
    const vIdentityCandidate = [eRow,
      ...eRow.querySelectorAll(`.bog ${sThreadKeySelector.split(',').join(', .bog ')}, .y6 ${sThreadKeySelector.split(',').join(', .y6 ')}`),
      ...[...eRow.querySelectorAll(`span${sThreadKeySelector.split(',').join(', span')}`)]
        .filter(eNode => eNode.textContent.trim()
          && !eNode.closest('[role="button"],button'))];
    for (const sAttribute of vsThreadIdAttribute) {
      for (const eCandidate of vIdentityCandidate) {
        const sValue = eCandidate.getAttribute(sAttribute);
        if (sValue) {
          return {
            key:`${sAttribute}:${sValue}`, node:eCandidate, attr:sAttribute,
          };
        }
      }
    }
    return null;
  }
  function fxIdentity(eRow) {
    const aPreviousIdentity = aIdentityMemory.get(eRow);
    // A known node retains its identity across hover changes and descendant redraws.
    // A changed value on the same canonical node can signify Gmail recycling a row.
    if (aPreviousIdentity?.node && eRow.contains(aPreviousIdentity.node)) {
      const sThreadId = aPreviousIdentity.node
        .getAttribute(aPreviousIdentity.attr);
      if (sThreadId) {
        aPreviousIdentity.key = `${aPreviousIdentity.attr}:${sThreadId}`;
        return aPreviousIdentity.key;
      }
    }
    if (aPreviousIdentity && typeof aPreviousIdentity.key === 'string') {
      return aPreviousIdentity.key;
    }
    const aCanonicalIdentity = faCanonicalIdentity(eRow);
    if (aCanonicalIdentity) {
      aIdentityMemory.set(eRow, aCanonicalIdentity);
      return aCanonicalIdentity.key;
    }
    if (aPreviousIdentity) return aPreviousIdentity.key;
    const xIdentity = eRow.id ? `dom:${eRow.id}` : eRow;
    aIdentityMemory.set(eRow, { key: xIdentity });
    return xIdentity;
  }
  function fvScan() {
    const vMessageEntry = [], aSeenIdentity = new Set();
    for (const eRow of document.querySelectorAll(sRowSelector)) {
      if (fbExtensionOwned(eRow)||!fbTrackedRemovalRow(eRow)) continue;
      let xIdentity = fxIdentity(eRow);
      if (aSeenIdentity.has(xIdentity)) xIdentity = eRow;
      aSeenIdentity.add(xIdentity);
      vMessageEntry.push({
        row: eRow, key: xIdentity, group: eRow.parentElement,
      });
    }
    return vMessageEntry;
  }
  // Copy presentation only. The temporary row is never interactive or recognized
  // as a Gmail message. Keep its full natural height; reveal it with a clipped viewport.
  const vsPresentationProperty = ['display','box-sizing','width','min-width','max-width','height','min-height','max-height','padding-top','padding-right','padding-bottom','padding-left',
    'border-top','border-right','border-bottom','border-left','background-color','background-image',
    'color','font-family','font-size','font-weight','font-style','line-height','letter-spacing',
    'text-align','vertical-align','white-space','text-overflow','overflow','flex','align-items',
    'justify-content','gap','position','top','right','bottom','left'];
  function faPresentation(eRow, bDetailed = false) {
    const aBounds = faBounds(eRow), eCopy = eRow.cloneNode(true);
    const veSource = [eRow,...eRow.querySelectorAll('*')];
    const veCopy = [eCopy,...eCopy.querySelectorAll('*')];
    const veCell = [...eRow.cells];
    const vrCellWidth = veCell.map(eCell => faBounds(eCell).width);
    for (let nCopyIndex = 0; nCopyIndex < veCopy.length; nCopyIndex++) {
      const eTarget = veCopy[nCopyIndex], eSource = veSource[nCopyIndex];
      if (bDetailed || nCopyIndex === 0 || veCell.includes(eSource)) {
        const aComputedStyle = getComputedStyle(eSource);
        for (const sProperty of vsPresentationProperty) {
          eTarget.style.setProperty(
            sProperty, aComputedStyle.getPropertyValue(sProperty),
          );
        }
      }
      const sLabel = [
        eSource.getAttribute('aria-label'),
        eSource.getAttribute('data-tooltip'),
        eSource.getAttribute('title'),
      ].filter(Boolean).join(' ');
      if (/(^|\b)(archive|delete|trash|mark as (un)?read|snooze|drag( handle)?|move to trash)(\b|$)/i.test(sLabel)
          || eSource.matches('.bqY,.bqX')) {
        eTarget.setAttribute('data-gsl-control','');
      }
      for (const sAttribute of eTarget.getAttributeNames()) {
        if (sAttribute === 'data-gsl-control') continue;
        if (sAttribute==='id'||sAttribute==='tabindex'||sAttribute==='href'
            ||sAttribute==='name'||sAttribute.startsWith('on')
            ||sAttribute.startsWith('data-')||sAttribute.startsWith('js')) {
          eTarget.removeAttribute(sAttribute);
        }
      }
    }
    eCopy.classList.remove('zA');
    eCopy.removeAttribute(sGrowAttribute);
    eCopy.style.removeProperty('--gsl-height');
    eCopy.querySelectorAll(
      'iframe,object,embed,script,style,link,form,video,audio,img',
    ).forEach(eNode => eNode.remove());
    fApplyStyle(eCopy, {
      height:fsPixel(aBounds.height), minHeight:'0', maxHeight:'none',
      transform:'none', translate:'none', animation:'none',
      transition:'none', pointerEvents:'none',
    });
    return {
      copy:eCopy, height:aBounds.height, width:aBounds.width,
      cellWidths:vrCellWidth,
      tableClass:eRow.closest('table')?.className || '',
      display:getComputedStyle(eRow).display,
    };
  }
  function feVisual(aPresentation, sKind) {
    const eWrap = document.createElement('div');
    eWrap.setAttribute(sVisualAttribute,'');
    eWrap.setAttribute('data-gsl-debug-kind', sKind);
    eWrap.setAttribute('aria-hidden','true');
    eWrap.inert = true;
    fApplyStyle(eWrap, {
      position:'fixed', margin:'0', padding:'0', overflow:'hidden',
      pointerEvents:'none', zIndex:'10', width:fsPixel(aPresentation.width),
      height:'1px',
    });
    const eTable = document.createElement('table');
    eTable.className = aPresentation.tableClass;
    fApplyStyle(eTable, {
      width:fsPixel(aPresentation.width), height:fsPixel(aPresentation.height),
      minHeight:fsPixel(aPresentation.height), maxHeight:'none',
      borderSpacing:'0', borderCollapse:'separate', tableLayout:'fixed',
      margin:'0', padding:'0', position:'static', transform:'none',
      pointerEvents:'none',
    });
    if(aPresentation.display === 'table-row') {
      const eColumnGroup = document.createElement('colgroup');
      for(const rWidth of aPresentation.cellWidths) {
        const eColumn = document.createElement('col');
        eColumn.style.width = fsPixel(rWidth);
        eColumnGroup.append(eColumn);
      }
      eTable.append(eColumnGroup);
    }
    const eClone = aPresentation.copy.cloneNode(true);
    eTable.createTBody().append(eClone);
    eWrap.append(eTable);
    document.body.append(eWrap);
    return eWrap;
  }
  function fPosition(eWrap,eRow) {
    const aRowBounds = faBounds(eRow);
    let rClipTop=0, rClipLeft=0, rClipRight=innerWidth;
    let rClipBottom=innerHeight;
    for(let eParent=eRow.parentElement;
        eParent&&eParent!==document.body;
        eParent=eParent.parentElement) {
      const aParentStyle=getComputedStyle(eParent);
      const aParentBounds=faBounds(eParent);
      if(/auto|scroll|hidden|clip/.test(aParentStyle.overflowY)) {
        rClipTop=Math.max(rClipTop,aParentBounds.top);
        rClipBottom=Math.min(rClipBottom,aParentBounds.bottom);
      }
      if(/auto|scroll|hidden|clip/.test(aParentStyle.overflowX)) {
        rClipLeft=Math.max(rClipLeft,aParentBounds.left);
        rClipRight=Math.min(rClipRight,aParentBounds.right);
      }
    }
    fApplyStyle(eWrap, {
      top:fsPixel(aRowBounds.top), left:fsPixel(aRowBounds.left),
      height:fsPixel(aRowBounds.height), width:fsPixel(aRowBounds.width),
      clipPath:`inset(${fsPixel(Math.max(0,rClipTop-aRowBounds.top))} ${fsPixel(Math.max(0,aRowBounds.right-rClipRight))} ${fsPixel(Math.max(0,aRowBounds.bottom-rClipBottom))} ${fsPixel(Math.max(0,rClipLeft-aRowBounds.left))})`,
    });
  }
  function fFinishGrow(aGrowState) {
    aGrowingRow.delete(aGrowState.row);
    aGrowState.row.removeAttribute(sGrowAttribute);
    aGrowState.row.style.removeProperty('--gsl-height');
    aGrowState.wrap.remove();
  }
  function fSetHeight(aGrowState,rHeight) {
    aGrowState.height = rHeight;
    aGrowState.row.style.setProperty('--gsl-height',fsPixel(rHeight));
  }
  function fStartGrow(eRow,aPriorGrow,sReason = 'inserted') {
    const aPresentation = faPresentation(eRow,true);
    if(aPresentation.height<=1 || aPresentation.height>1000) return;
    const aGrowState = {
      row:eRow, p:aPresentation, wrap:feVisual(aPresentation, 'reveal'), start:null,
      height:Math.min(aPriorGrow?.height??1,aPresentation.height),
      remaining:aPriorGrow?.remaining??msGrow,
    };
    // Both the in-flow height and visual clipping are set in this observer callback,
    // before yielding to the browser. No full-sized intermediate frame is painted.
    fSetHeight(aGrowState,aGrowState.height);
    eRow.setAttribute(sGrowAttribute,'');
    aGrowingRow.set(eRow,aGrowState);
    fPosition(aGrowState.wrap,eRow);
    if(Math.abs(faBounds(eRow).height-aGrowState.height)>2) {
      // Unknown Gmail layout; never conceal a row we cannot safely collapse.
      fDebug('reveal skipped: layout would not shrink', eRow);
      fFinishGrow(aGrowState); return;
    }
    fDebug(`reveal: ${sReason}`, eRow);
    aGrowState.from=aGrowState.height;
    fSchedule();
  }
  function fRemoveGap(aGapState) {
    setGap.delete(aGapState);
    aGapState.row.remove();
    aGapState.wrap.remove();
  }
  // @implements s-4kdf1s@3494ec5
  // @implements s-drmg3l@6d76175
  // @implements s-s5moyq@4d6c288
  // @implements s-z7ztxy@69bcec4
  // @tested-by #t-atcno8
  // @tested-by #t-tbvaqf
  // @tested-by #t-9rz5ed
  function fStartRemovalRollup(eRow,eAction,sLabel) {
    if(aRemovalRollupByRow.has(eRow))return true;
    const rHeight=faBounds(eRow).height;
    if(rHeight<=1||rHeight>1000) {
      fDebug(`click passed: row height ${Math.round(rHeight)}px outside rollup range`, eRow);
      return false;
    }
    const aRollupState={
      row:eRow,action:eAction,start:null,duration:msFade,
      threadKey:faCanonicalIdentity(eRow)?.key ?? null,
      label:sLabel,
      from:rHeight,height:rHeight,
      oldHeightValue:eRow.style.getPropertyValue('--gsl-height'),
      oldHeightPriority:eRow.style.getPropertyPriority('--gsl-height'),
      actionDispatched:false,
    };
    fSetHeight(aRollupState,aRollupState.height);
    eRow.setAttribute(sRollupAttribute,'');
    let rActualHeight = faBounds(eRow).height;
    // CSS height can exclude padding and borders that the rendered bounds include.
    if (rActualHeight - rHeight > 2 && rActualHeight < 2 * rHeight) {
      aRollupState.from = 2 * rHeight - rActualHeight;
      fSetHeight(aRollupState, aRollupState.from);
      rActualHeight = faBounds(eRow).height;
      if (Math.abs(rActualHeight - rHeight) <= 2) {
        fDebug(`rollup calibrated: CSS height ${Math.round(aRollupState.from)}px, rendered ${Math.round(rActualHeight)}px`, eRow);
      }
    }
    if (Math.abs(rActualHeight - rHeight) > 2) {
      aRollupState.bFade = true;
      eRow.setAttribute(sRollupAttribute, 'fade');
      fRestoreRollupHeight(aRollupState);
      fDebug(`rollup layout changed from ${Math.round(rHeight)}px to ${Math.round(rActualHeight)}px: fading original row`, eRow);
    }
    aRemovalRollupByRow.set(eRow,aRollupState);
    setRemovalRollup.add(aRollupState);
    fSchedule();
    return true;
  }
  function fRestoreRollupHeight(aRollupState) {
    const eRow = aRollupState.row;
    if (aRollupState.oldHeightValue) {
      eRow.style.setProperty('--gsl-height', aRollupState.oldHeightValue,
        aRollupState.oldHeightPriority);
    } else {
      eRow.style.removeProperty('--gsl-height');
    }
  }
  function fRemoveRemovalRollup(aRollupState,bRestore=true) {
    setRemovalRollup.delete(aRollupState);
    aRemovalRollupByRow.delete(aRollupState.row);
    if(bRestore&&aRollupState.row.isConnected) {
      aRollupState.row.removeAttribute(sRollupAttribute);
      fRestoreRollupHeight(aRollupState);
      if (aRollupState.bFade) aRollupState.row.style.removeProperty('--gsl-rollup-opacity');
    }
  }
  // @implements s-z7ztxy@69bcec4
  // @tested-by #t-9rz5ed
  function fSetRollupProgress(aRollupState,rProgress) {
    const rRemaining = Math.max(0, 1 - rProgress);
    if (aRollupState.bFade) {
      aRollupState.row.style.setProperty('--gsl-rollup-opacity', String(rRemaining));
    } else {
      fSetHeight(aRollupState, aRollupState.from * rRemaining);
    }
  }
  const fbEnabledAction = eAction => !eAction.disabled
    && eAction.getAttribute('aria-disabled') !== 'true';

  // @implements s-iqlu26@6c9ce0b
  // @implements s-fw902p@b80bf71
  // @tested-by #t-qsk5g7
  // @tested-by #t-gudedf
  function feReplayControl(aRollupState) {
    const { row:eRow, action:eOriginal, threadKey:sThreadKey, label:sLabel } = aRollupState;
    if ((faCanonicalIdentity(eRow)?.key ?? null) !== sThreadKey) {
      fDebug('replay canceled: the row now represents a different or unknown thread', eRow);
      return null;
    }
    const fbMatches = eControl => eControl.closest('tr') === eRow
      && !fbExtensionOwned(eControl) && fbEnabledAction(eControl)
      && fsActionLabel(eControl) === sLabel;
    if (eOriginal.matches(sActionSelector) && fbMatches(eOriginal)) return eOriginal;
    const veCandidate = sThreadKey
      ? [...eRow.querySelectorAll(sActionSelector)].filter(fbMatches)
      : [];
    if (veCandidate.length === 1) return veCandidate[0];
    fDebug('replay canceled: no unique matching control for the original thread', eRow);
    return null;
  }

  // @implements s-iqlu26@6c9ce0b
  // @implements s-fw902p@b80bf71
  // @implements s-h7wjt5@82c1233
  // @tested-by #t-qsk5g7
  // @tested-by #t-gudedf
  // @tested-by #t-atcno8
  function fReplayRemoval(aRollupState,rNow) {
    const eRow = aRollupState.row;
    const eControl = feReplayControl(aRollupState);
    if (!eControl) {
      fRemoveRemovalRollup(aRollupState);
      return;
    }
    if (bDebug) {
      const rHeight = Math.round(faBounds(eRow).height);
      const sControl = eControl === aRollupState.action ? 'connected' : 'replaced on same thread';
      fDebug(`replay: row height ${rHeight}px, control ${sControl}`, eRow);
    }
    aRollupState.actionDispatched = true;
    aRollupState.actionTime = rNow;
    setCompletedRollupRow.add(eRow);
    setReplayedAction.add(eControl);
    try {
      eControl.click();
    } catch (aError) {
      setCompletedRollupRow.delete(eRow);
      fRemoveRemovalRollup(aRollupState);
      console.warn('Gmail False Click Stopper: could not replay removal action',aError);
    } finally {
      setReplayedAction.delete(eControl);
    }
  }

  // @implements s-4kdf1s@3494ec5
  // @implements s-lis5fp@9d15a44
  // @implements s-o97zrq@341e64f
  // @implements s-awo5xy@e614c6a
  // @tested-by #t-atcno8
  // @tested-by #t-lypioi
  // @tested-by #t-zf5deb
  function fHandleRemovalAction(aEvent) {
    const eTarget=aEvent.target?.nodeType===1?aEvent.target:null;
    const eAction=eTarget?.closest(sActionSelector);
    const eRow=eAction?.closest('tr')
      ||eTarget?.closest(sRowSelector);
    if(!eRow)return;
    if(eAction&&setReplayedAction.has(eAction)) {
      setReplayedAction.delete(eAction);
      fDebug('replayed click passed to Gmail', eRow);
      return;
    }
    const aRollupState = aRemovalRollupByRow.get(eRow);
    if(aRollupState) {
      // Gmail can dispatch a second event while completing its delegated action.
      if (aRollupState.actionDispatched && !aRollupState.bFollowUpPassed
          && !aEvent.isTrusted && eAction && aRollupState.threadKey
          && feReplayControl(aRollupState) === eAction) {
        aRollupState.bFollowUpPassed = true;
        fDebug('Gmail follow-up click passed', eRow);
        return;
      }
      fDebug('click blocked: rollup already active', eRow);
      aEvent.preventDefault();
      aEvent.stopImmediatePropagation();
      return;
    }
    if(!eAction) {
      fDebug('click passed: no action control', eRow);
      return;
    }
    const sLabel=fsActionLabel(eAction);
    if(!/(^|\b)(archive|delete|trash)(\b|$)/i.test(sLabel)
        ||!fbEnabledAction(eAction)) {
      fDebug('click passed: control is disabled or is not Archive/Delete', eRow);
      return;
    }
    if(!fStartRemovalRollup(eRow,eAction,sLabel))return;
    aEvent.preventDefault();
    aEvent.stopImmediatePropagation();
    const sAnimation = aRemovalRollupByRow.get(eRow).bFade ? 'fade' : 'rollup';
    fDebug(`click held: ${sAnimation} over ${msFade}ms`, eRow);
  }
  // @implements s-iu8kcc@668cb8b
  // @implements s-518aou@d207dff
  // @tested-by #t-q2zp3d
  function fbReattachGap(aGapState) {
    const vCurrentEntry = fvScan();
    const aAnchorEntry = vCurrentEntry.find(aEntry =>
      aEntry.key === aGapState.anchorKey) || vCurrentEntry[0];
    const eParent = aAnchorEntry?.row.parentElement
      || (aGapState.group?.isConnected ? aGapState.group : null);
    if (!eParent?.isConnected
        || !['TBODY','THEAD','TFOOT'].includes(eParent.tagName)) return false;
    if (eParent !== aGapState.group) aGapState.preserveLeft = true;
    const eReference = aAnchorEntry?.row.isConnected
      ? (aGapState.after ? aAnchorEntry.row.nextSibling : aAnchorEntry.row)
      : null;
    eParent.insertBefore(aGapState.row,eReference);
    aGapState.group = eParent;
    return true;
  }
  // @implements s-iu8kcc@668cb8b
  // @tested-by #t-q2zp3d
  function fStartGap(aEntry,eAnchor,bAfter=false,bSmooth=false) {
    const aPresentation = aEntry.snapshot;
    if(!aPresentation||aPresentation.height<=1)return;
    const eParent=eAnchor?.isConnected?eAnchor.parentElement:aEntry.group;
    if(!eParent?.isConnected
        ||!['TBODY','THEAD','TFOOT'].includes(eParent.tagName))return;
    const eGapRow=document.createElement('tr');
    eGapRow.setAttribute(sGapAttribute,'');
    eGapRow.setAttribute('aria-hidden','true');
    eGapRow.inert=true;
    const eGapCell=document.createElement('td');
    eGapCell.colSpan=Math.max(1,eAnchor?.cells.length||0,
      aPresentation.cellWidths.length);
    fApplyStyle(eGapRow, {
      height:fsPixel(aPresentation.height),padding:'0',margin:'0',
      border:'0',pointerEvents:'none',
    });
    fApplyStyle(eGapCell, {
      height:fsPixel(aPresentation.height),padding:'0',margin:'0',
      border:'0',lineHeight:'0',fontSize:'0',boxSizing:'border-box',
    });
    eGapRow.append(eGapCell);
    eParent.insertBefore(
      eGapRow,
      eAnchor?.isConnected
        ? (bAfter?eAnchor.nextSibling:eAnchor)
        : null,
    );
    const aGapState = {
      row:eGapRow, cell:eGapCell, wrap:feVisual(aPresentation, 'removal'),
      height:aPresentation.height, start:null, smooth:bSmooth,
      fadeDuration:msFade, growDuration:msGrow,
      anchorKey:eAnchor?.isConnected?fxIdentity(eAnchor):null,
      group:eParent, after:bAfter, preserveLeft:false,
    };
    setGap.add(aGapState);
    fPosition(aGapState.wrap,eGapRow);
    aGapState.fixedLeft = aGapState.wrap.style.left;
    fDebug(`removal copy: ${bSmooth ? 'moved from old position' : 'removed'}`, aEntry.row);
    fSchedule();
  }
  // @implements s-iu8kcc@668cb8b
  // @tested-by #t-2bzkx1
  function fStartBlankGap(aEntry,eAnchor,bAfter=false) {
    const aPresentation=aEntry.snapshot;
    const eParent=aEntry.row.parentElement;
    if(!aPresentation||aPresentation.height<=1
        ||!eParent?.isConnected
        ||!['TBODY','THEAD','TFOOT'].includes(eParent.tagName))return;
    const eGapRow=document.createElement('tr');
    eGapRow.setAttribute(sGapAttribute,'');
    eGapRow.setAttribute('aria-hidden','true');
    eGapRow.inert=true;
    const eGapCell=document.createElement('td');
    eGapCell.colSpan=Math.max(1,eAnchor?.cells.length||0,
      aPresentation.cellWidths.length);
    fApplyStyle(eGapRow, {
      height:fsPixel(aPresentation.height),padding:'0',margin:'0',
      border:'0',pointerEvents:'none',
    });
    fApplyStyle(eGapCell, {
      height:fsPixel(aPresentation.height),padding:'0',margin:'0',
      border:'0',lineHeight:'0',fontSize:'0',boxSizing:'border-box',
    });
    eGapRow.append(eGapCell);
    eParent.replaceChild(eGapRow,aEntry.row);
    const aGapState={
      row:eGapRow,cell:eGapCell,wrap:feVisual(aPresentation, 'removal'),
      height:aPresentation.height,start:null,smooth:false,
      fadeDuration:msFade,growDuration:msGrow,
      anchorKey:eAnchor?.isConnected?fxIdentity(eAnchor):null,
      group:eParent,after:bAfter,preserveLeft:false,
    };
    setGap.add(aGapState);
    fPosition(aGapState.wrap,eGapRow);
    aGapState.fixedLeft=aGapState.wrap.style.left;
    fDebug('removal copy: Gmail cleared the original row', aEntry.row);
    fSchedule();
  }
  function fSchedule() {
    if(!idAnimationFrame)idAnimationFrame=requestAnimationFrame(fTick);
  }
  // @implements s-iu8kcc@668cb8b
  // @implements s-518aou@d207dff
  // @implements s-drmg3l@6d76175
  // @implements s-h7wjt5@82c1233
  // @tested-by #t-q2zp3d
  // @tested-by #t-atcno8
  function fTick(rNow) {
    idAnimationFrame=0;
    for(const aGrowState of [...aGrowingRow.values()]){
      if(!aGrowState.row.isConnected){fFinishGrow(aGrowState);continue;}
      if(aGrowState.start===null)aGrowState.start=rNow;
      const rProgress=Math.min(1,
        (rNow-aGrowState.start)/Math.max(1,aGrowState.remaining));
      if(rProgress>=1){fFinishGrow(aGrowState);continue;}
      fSetHeight(aGrowState,
        aGrowState.from+(aGrowState.p.height-aGrowState.from)*rProgress);
    }
    for(const aGapState of [...setGap]){
      // Gmail may detach the whole table section before the replacement rows arrive.
      if(!aGapState.row.isConnected)fbReattachGap(aGapState);
      if(aGapState.start===null)aGapState.start=rNow;
      const rElapsed=rNow-aGapState.start;
      if(rElapsed>=aGapState.fadeDuration){
        if(!aGapState.smooth
            ||rElapsed>=aGapState.fadeDuration+aGapState.growDuration){
          fRemoveGap(aGapState);
          continue;
        }
        const rHeight=aGapState.height*(1-(rElapsed-aGapState.fadeDuration)
          /Math.max(1,aGapState.growDuration));
        aGapState.row.style.height=fsPixel(rHeight);
        aGapState.cell.style.height=fsPixel(rHeight);
      }
      aGapState.wrap.style.opacity=String(Math.max(0,
        1-rElapsed/Math.max(1,aGapState.fadeDuration)));
    }
    // Measure after all layout writes so multiple simultaneous insertions stay contiguous.
    for(const aGrowState of aGrowingRow.values()) {
      fPosition(aGrowState.wrap,aGrowState.row);
    }
    for(const aGapState of setGap) {
      if(!aGapState.row.isConnected)continue;
      fPosition(aGapState.wrap,aGapState.row);
      if(aGapState.preserveLeft) {
        aGapState.wrap.style.left=aGapState.fixedLeft;
      }
    }
    for(const aRollupState of [...setRemovalRollup]) {
      if(!aRollupState.row.isConnected) {
        fDebug(aRollupState.actionDispatched ? 'row detached after replay' : 'row detached before replay', aRollupState.row);
        fRemoveRemovalRollup(aRollupState,false);
        continue;
      }
      if(aRollupState.start===null)aRollupState.start=rNow;
      const rProgress=Math.min(1,
        (rNow-aRollupState.start)/Math.max(1,aRollupState.duration));
      fSetRollupProgress(aRollupState,rProgress);
      if (bDebug && rProgress >= 0.5 && !aRollupState.bDebugSampled) {
        aRollupState.bDebugSampled = true;
        if (aRollupState.bFade) {
          fDebug(`fade: opacity ${Math.round((1 - rProgress) * 100)}%`, aRollupState.row);
        } else {
          const rHeight = Math.round(faBounds(aRollupState.row).height);
          fDebug(`rollup: requested ${Math.round(aRollupState.height)}px, actual ${rHeight}px`, aRollupState.row);
        }
      }
      if(rProgress>=1&&!aRollupState.actionDispatched) {
        fReplayRemoval(aRollupState,rNow);
      }
      if(aRollupState.actionDispatched
          &&rNow-aRollupState.actionTime>1500) {
        fDebug('row still present after replay: restoring height', aRollupState.row);
        setCompletedRollupRow.delete(aRollupState.row);
        fRemoveRemovalRollup(aRollupState);
      }
    }
    if(aGrowingRow.size||setGap.size||setRemovalRollup.size)fSchedule();
  }
  // @implements s-xtrmtj@77511d0
  // @implements s-32y0yq@bfaa691
  // @implements s-muddzb@580fb4e
  // @implements s-iu8kcc@668cb8b
  // @tested-by #t-8ujc79
  // @tested-by #t-avuhrg
  // @tested-by #t-q2zp3d
  function fReset(bPreserveDeletionFade=false) {
    for(const aGrowState of [...aGrowingRow.values()]) {
      fFinishGrow(aGrowState);
    }
    if(!bPreserveDeletionFade) {
      for(const aGapState of [...setGap])fRemoveGap(aGapState);
      for(const aRollupState of [...setRemovalRollup]) {
        fRemoveRemovalRollup(aRollupState);
      }
    }
    if(idAnimationFrame) {
      cancelAnimationFrame(idAnimationFrame);
      idAnimationFrame=0;
    }
    if(bPreserveDeletionFade&&(setGap.size||setRemovalRollup.size))fSchedule();
  }
  // @implements s-dmfk38@c06a858
  // @tested-by #t-5f7o0f
  function fSnapshot(aEntry) {
    if(!aGrowingRow.has(aEntry.row)) {
      // Snapshot all descendant styles so a detached visual copy retains the
      // message's responsive wrapping when Gmail's row class is no longer present.
      aEntry.snapshot=faPresentation(aEntry.row,true);
    } else {
      aEntry.snapshot=aGrowingRow.get(aEntry.row).p;
    }
  }
  // Keep the longest increasing subsequence of surviving thread positions.
  // Other threads have actually moved (for example, an incoming reply bumped
  // an existing conversation to the top). Treat those as a reveal at the new
  // location and a smoothly closing gap at the old one, not a sudden jump.
  function fvMovedRow(vPreviousEntry,vNextEntry,aMatchedEntry) {
    const vMatchedEntry=vNextEntry.filter(aEntry=>
      aMatchedEntry.has(aEntry));
    const vnPreviousIndex=vMatchedEntry.map(aEntry=>
      vPreviousEntry.indexOf(aMatchedEntry.get(aEntry)));
    const vcIncreasingLength=vnPreviousIndex.map(()=>1);
    const vnPreviousNode=vnPreviousIndex.map(()=>-1);
    let nBestIndex=-1;
    for(let nNextIndex=0;nNextIndex<vnPreviousIndex.length;nNextIndex++){
      for(let nPreviousIndex=0;nPreviousIndex<nNextIndex;nPreviousIndex++) {
        if(vnPreviousIndex[nPreviousIndex]<vnPreviousIndex[nNextIndex]
            &&vcIncreasingLength[nPreviousIndex]+1
              >vcIncreasingLength[nNextIndex]) {
          vcIncreasingLength[nNextIndex]
            =vcIncreasingLength[nPreviousIndex]+1;
          vnPreviousNode[nNextIndex]=nPreviousIndex;
        }
      }
      if(nBestIndex<0
          ||vcIncreasingLength[nNextIndex]>vcIncreasingLength[nBestIndex]) {
        nBestIndex=nNextIndex;
      }
    }
    const setStationaryEntry=new Set();
    while(nBestIndex>=0) {
      setStationaryEntry.add(vMatchedEntry[nBestIndex]);
      nBestIndex=vnPreviousNode[nBestIndex];
    }
    return vMatchedEntry.filter(aEntry=>!setStationaryEntry.has(aEntry));
  }
  // @implements s-iu8kcc@668cb8b
  // @implements s-4kdf1s@3494ec5
  // @implements s-drmg3l@6d76175
  // @implements s-h7wjt5@82c1233
  // @tested-by #t-2bzkx1
  // @tested-by #t-atcno8
  function fUpdate() {
    const sNextRoute=location.pathname+location.hash;
    let vNextEntry=fvScan();
    if(!bInitialized||sNextRoute!==sRoute) {
      fReset();
      sRoute=sNextRoute;
      vPreviousMessageEntry=vNextEntry;
      vNextEntry.forEach(fSnapshot);
      bInitialized=true;
      return;
    }
    const vPriorEntry=vPreviousMessageEntry;
    const setBlankedEntry=new Set(vPriorEntry.filter(aEntry=>
      aEntry.row.isConnected
        &&!aRemovalRollupByRow.has(aEntry.row)
        &&aEntry.snapshot?.copy.textContent.trim()
        &&!aEntry.row.textContent.trim()
        &&faBounds(aEntry.row).height>1));
    if(setBlankedEntry.size) {
      for(const aEntry of setBlankedEntry) {
        const nEntryIndex=vPriorEntry.indexOf(aEntry);
        const aFollowingEntry=vPriorEntry.slice(nEntryIndex+1)
          .find(aCandidateEntry=>!setBlankedEntry.has(aCandidateEntry)
            &&aCandidateEntry.row.isConnected);
        const aPrecedingEntry=vPriorEntry.slice(0,nEntryIndex).reverse()
          .find(aCandidateEntry=>!setBlankedEntry.has(aCandidateEntry)
            &&aCandidateEntry.row.isConnected);
        const aAnchorEntry=aFollowingEntry||aPrecedingEntry;
        fStartBlankGap(aEntry,aAnchorEntry?.row,!aFollowingEntry);
      }
      vPreviousMessageEntry=vPriorEntry.filter(aEntry=>
        !setBlankedEntry.has(aEntry));
      vNextEntry=fvScan();
    }
    const vPreviousEntry=vPreviousMessageEntry;
    const aEntryByRow=new Map(vPreviousEntry.map(aEntry=>
      [aEntry.row,aEntry]));
    const aEntryByIdentity=new Map(vPreviousEntry.map(aEntry=>
      [aEntry.key,aEntry]));
    const aMatchedEntry=new Map(), setUsedEntry=new Set();
    for(const aNextEntry of vNextEntry) {
      let aPreviousEntry=aEntryByRow.get(aNextEntry.row);
      if(aPreviousEntry
          &&typeof aPreviousEntry.key==='string'
          &&typeof aNextEntry.key==='string'
          &&aPreviousEntry.key!==aNextEntry.key
          &&!aPreviousEntry.key.startsWith('dom:')) {
        aPreviousEntry=undefined;
      }
      aPreviousEntry=aPreviousEntry
        ||aEntryByIdentity.get(aNextEntry.key);
      if(aPreviousEntry&&!setUsedEntry.has(aPreviousEntry)) {
        aMatchedEntry.set(aNextEntry,aPreviousEntry);
        setUsedEntry.add(aPreviousEntry);
        aNextEntry.snapshot=aPreviousEntry.snapshot;
      }
    }
    const vAddedEntry=vNextEntry.filter(aEntry=>
      !aMatchedEntry.has(aEntry));
    const vRemovedEntry=vPreviousEntry.filter(aEntry=>
      !setUsedEntry.has(aEntry));
    // Same row sequence: do absolutely nothing, even when hover changes its size.
    // A matching replacement node still needs its snapshot (and any active growth).
    const bSame=vPreviousEntry.length===vNextEntry.length
      &&vNextEntry.every((aEntry,nEntryIndex)=>
        aMatchedEntry.get(aEntry)===vPreviousEntry[nEntryIndex]
          &&aEntry.row===vPreviousEntry[nEntryIndex].row);
    if(bSame) {
      vPreviousMessageEntry=vNextEntry;
      return;
    }
    const bBulk=vAddedEntry.length+vRemovedEntry.length>cChangeLimit
      ||(!aMatchedEntry.size&&vPreviousEntry.length>0
        &&vNextEntry.length>0
        &&Math.max(vPreviousEntry.length,vNextEntry.length)>2);
    if(bBulk) {
      fReset(true);
      vPreviousMessageEntry=vNextEntry;
      vNextEntry.forEach(fSnapshot);
      return;
    }
    const vMovedEntry=fvMovedRow(
      vPreviousEntry,vNextEntry,aMatchedEntry,
    );
    if(vMovedEntry.length>cChangeLimit) {
      fReset(true);
      vPreviousMessageEntry=vNextEntry;
      vNextEntry.forEach(fSnapshot);
      return;
    }
    for(const aNextEntry of vNextEntry) {
      const aPreviousEntry=aMatchedEntry.get(aNextEntry);
      if(!aPreviousEntry||aPreviousEntry.row===aNextEntry.row)continue;
      const aGrowState=aGrowingRow.get(aPreviousEntry.row);
      let aPriorGrow;
      if(aGrowState) {
        aPriorGrow={
          height:aGrowState.height,
          remaining:aGrowState.remaining*(1-(aGrowState.height-aGrowState.from)
            /Math.max(1,aGrowState.p.height-aGrowState.from)),
        };
        fFinishGrow(aGrowState);
        fStartGrow(aNextEntry.row,aPriorGrow,'continued on replacement row');
      }
      fSnapshot(aNextEntry);
    }
    // Unsolicited deletions hold their old layout slot while fading. Deliberate
    // row actions use a rollup so following rows move with the shrinking row.
    const setMovedOldEntry=new Set(vMovedEntry.map(aEntry=>
      aMatchedEntry.get(aEntry)));
    const fbStationary=aEntry=>setUsedEntry.has(aEntry)
      &&!setMovedOldEntry.has(aEntry);
    for(const aEntry of [...vRemovedEntry,...setMovedOldEntry]) {
      if(setCompletedRollupRow.has(aEntry.row)) {
        fDebug('row left message list after replay', aEntry.row);
        const aRollupState=aRemovalRollupByRow.get(aEntry.row);
        if(aRollupState)fRemoveRemovalRollup(aRollupState,false);
        setCompletedRollupRow.delete(aEntry.row);
        continue;
      }
      if (aRemovalRollupByRow.has(aEntry.row)) {
        fDebug('row left message list before replay', aEntry.row);
      }
      const aGrowState=aGrowingRow.get(aEntry.row);
      if(aGrowState)fFinishGrow(aGrowState);
      const nEntryIndex=vPreviousEntry.indexOf(aEntry);
      const aFollowingEntry=vPreviousEntry.slice(nEntryIndex+1)
        .find(fbStationary);
      const aPrecedingEntry=vPreviousEntry.slice(0,nEntryIndex)
        .reverse().find(fbStationary);
      const eAnchor=vNextEntry.find(aCandidateEntry=>
        aMatchedEntry.get(aCandidateEntry)
          ===(aFollowingEntry||aPrecedingEntry));
      if(eAnchor||!vNextEntry.length) {
        fStartGap(aEntry,eAnchor?.row,!aFollowingEntry,
          setMovedOldEntry.has(aEntry));
      }
    }
    const setMovedEntry = new Set(vMovedEntry);
    for(const aEntry of [...vAddedEntry,...vMovedEntry]) {
      const aGrowState=aGrowingRow.get(aEntry.row);
      if(aGrowState)fFinishGrow(aGrowState);
      fStartGrow(aEntry.row, undefined, setMovedEntry.has(aEntry) ? 'moved to new position' : 'inserted');
      fSnapshot(aEntry);
    }
    vPreviousMessageEntry=vNextEntry;
  }
  // @implements s-sf2e5o@d35bcd3
  // @implements s-j4aw9v@4f005a2
  // @tested-by #t-byj0y7
  function fSafeUpdate() {
    try {
      fUpdate();
    } catch(aError) {
      fReset();
      vPreviousMessageEntry=[];
      bInitialized=false;
      console.warn('Gmail Smooth List: skipped update',aError);
    }
  }
  function fbContainsMessageRow(eNode) {
    return eNode?.nodeType===1&&!fbExtensionOwned(eNode)
      &&(fbMessageRow(eNode)||!!eNode.querySelector(sRowSelector));
  }
  function fbClassHasToken(sClass) {
    return (sClass||'').split(/\s+/).includes('zA');
  }
  function fsVisibilityStyle(sStyle) {
    return ((sStyle||'').match(
      /(?:^|;)\s*(?:display|visibility)\s*:[^;]+/gi,
    )||[]).join(';');
  }
  // @implements s-iu8kcc@668cb8b
  // @tested-by #t-2bzkx1
  function fbMutationRelevant(aMutationRecord) {
    const eTarget=aMutationRecord.target;
    if(fbExtensionOwned(eTarget))return false;
    if(aMutationRecord.type==='childList') {
      return [...aMutationRecord.addedNodes,
        ...aMutationRecord.removedNodes].some(fbContainsMessageRow)
        ||!!eTarget.closest?.(sRowSelector)&&!fbExtensionOwned(eTarget);
    }
    if(aMutationRecord.attributeName==='class') {
      return eTarget.tagName==='TR'
        &&fbClassHasToken(aMutationRecord.oldValue)
          !==fbClassHasToken(eTarget.className);
    }
    if(aMutationRecord.attributeName==='style') {
      return (fbMessageRow(eTarget)
        ||eTarget.matches('table,tbody,[role="main"]'))
        &&fsVisibilityStyle(aMutationRecord.oldValue)
          !==fsVisibilityStyle(eTarget.getAttribute('style'));
    }
    if(aMutationRecord.attributeName==='hidden'
        ||aMutationRecord.attributeName==='aria-hidden') {
      return fbMessageRow(eTarget)
        ||eTarget.matches('table,tbody,[role="main"]');
    }
    if(vsThreadIdAttribute.includes(aMutationRecord.attributeName)) {
      const eRow=eTarget.closest(sRowSelector);
      if(!eRow)return false;
      const aKnownIdentity=aIdentityMemory.get(eRow);
      return eTarget===eRow||eTarget===aKnownIdentity?.node
        ||(!aKnownIdentity?.node&&!!eTarget.closest('.bog,.y6'));
    }
    return false;
  }
  for (const sEvent of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click']) {
    window.addEventListener(sEvent, fDebugInput, { capture: true, passive: true });
  }
  // @implements s-4kdf1s@3494ec5
  // @tested-by #t-atcno8
  window.addEventListener('click',fHandleRemovalAction,true);
  let bBodyObserverInstalled=false;
  const fObserveBody=()=>{
    if(bBodyObserverInstalled||!document.body)return;
    bBodyObserverInstalled=true;
    if (bDebug && !eDebugPanel?.isConnected) fDebug('Visual diagnostics enabled');
    fSafeUpdate();
    new MutationObserver(vMutationRecord=>{
      if(vMutationRecord.some(fbMutationRelevant))fSafeUpdate();
    }).observe(document.body,{
      subtree:true,childList:true,attributes:true,attributeOldValue:true,
      attributeFilter:['class','style','hidden','aria-hidden',
        ...vsThreadIdAttribute],
    });
  };
  if(document.body)fObserveBody();
  else document.addEventListener('DOMContentLoaded',fObserveBody,{once:true});
  addEventListener('hashchange',()=>{fReset();fSafeUpdate();});
  addEventListener('resize',()=>{
    fReset(true);
    bInitialized=false;
    fSafeUpdate();
  },{passive:true});
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden) {
      fReset(true);
      bInitialized=false;
    } else {
      fSafeUpdate();
    }
  });
})();
