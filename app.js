import * as pdfjsLib from './vendor/pdf.min.mjs';

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL('./vendor/pdf.worker.min.mjs', import.meta.url).href;

const TEST_PDF_B64 = 'JVBERi0xLjQKMSAwIG9iago8PCAvVHlwZSAvQ2F0YWxvZyAvUGFnZXMgMiAwIFIgPj4KZW5kb2JqCjIgMCBvYmoKPDwgL1R5cGUgL1BhZ2VzIC9LaWRzIFszIDAgUl0gL0NvdW50IDEgPj4KZW5kb2JqCjMgMCBvYmoKPDwgL1R5cGUgL1BhZ2UgL1BhcmVudCAyIDAgUiAvTWVkaWFCb3ggWzAgMCA1OTUgODQyXSAvUmVzb3VyY2VzIDw8IC9Gb250IDw8IC9GMSA0IDAgUiA+PiA+PiAvQ29udGVudHMgNSAwIFIgPj4KZW5kb2JqCjQgMCBvYmoKPDwgL1R5cGUgL0ZvbnQgL1N1YnR5cGUgL1R5cGUxIC9CYXNlRm9udCAvSGVsdmV0aWNhID4+CmVuZG9iago1IDAgb2JqCjw8IC9MZW5ndGggODIgPj4Kc3RyZWFtCkJUIC9GMSAxOCBUZiA3MiA3MjAgVGQgKERvY3VtZW50byBkZSBwcnVlYmEgZGUgZmlybWFyLXBkZi4gU2luIHZhbG9yIGxlZ2FsLikgVGogRVQKZW5kc3RyZWFtCmVuZG9iagp4cmVmCjAgNgowMDAwMDAwMDAwIDY1NTM1IGYgCjAwMDAwMDAwMDkgMDAwMDAgbiAKMDAwMDAwMDA1OCAwMDAwMCBuIAowMDAwMDAwMTE1IDAwMDAwIG4gCjAwMDAwMDAyNDEgMDAwMDAgbiAKMDAwMDAwMDMxMSAwMDAwMCBuIAp0cmFpbGVyCjw8IC9TaXplIDYgL1Jvb3QgMSAwIFIgPj4Kc3RhcnR4cmVmCjQ0MwolJUVPRgo=';

const els = {
  pdfInput: document.querySelector('#pdfInput'),
  pdfName: document.querySelector('#pdfName'),
  signatureInput: document.querySelector('#signatureInput'),
  signatureList: document.querySelector('#signatureList'),
  noSignatures: document.querySelector('#noSignatures'),
  exportSignatures: document.querySelector('#exportSignatures'),
  importInput: document.querySelector('#importInput'),
  sizeRange: document.querySelector('#sizeRange'),
  acceptPlacement: document.querySelector('#acceptPlacement'),
  duplicatePlacement: document.querySelector('#duplicatePlacement'),
  deletePlacement: document.querySelector('#deletePlacement'),
  downloadStamped: document.querySelector('#downloadStamped'),
  placeDigital: document.querySelector('#placeDigital'),
  signCertificate: document.querySelector('#signCertificate'),
  status: document.querySelector('#status'),
  downloadArea: document.querySelector('#downloadArea'),
  prevPage: document.querySelector('#prevPage'),
  nextPage: document.querySelector('#nextPage'),
  pageInfo: document.querySelector('#pageInfo'),
  pageWrap: document.querySelector('#pageWrap'),
  emptyState: document.querySelector('#emptyState'),
  canvas: document.querySelector('#pdfCanvas'),
  overlay: document.querySelector('#overlay'),
};

const state = {
  signatures: [],
  selectedSignatureId: null,
  pdfBytes: null,
  pdfFileName: null,
  pdfDoc: null,
  pageNumber: 1,
  viewport: null,
  placements: [], // {id, signatureId, page, x, y, width} x/y/width as fractions of displayed page; y from top
  selectedPlacementId: null,
  digitalPlacement: null, // {page, x, y, width} fracciones de la página visible
  digitalSelected: false,
  renderTask: null,
};

function setStatus(message) {
  els.status.textContent = message;
}

function uid() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function selectedSignature() {
  return state.signatures.find((s) => s.id === state.selectedSignatureId) || null;
}

function selectedPlacement() {
  return state.placements.find((p) => p.id === state.selectedPlacementId) || null;
}

// ---------- IndexedDB: firmas guardadas solo en este navegador ----------
const DB_NAME = 'firmar-pdf';
const STORE = 'signatures';

function openDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(STORE, { keyPath: 'id' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function dbAll() {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const request = db.transaction(STORE, 'readonly').objectStore(STORE).getAll();
    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject(request.error);
  });
}

async function dbPut(signature) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(signature);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function dbDelete(id) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function loadSignatures() {
  try {
    state.signatures = (await dbAll()).sort((a, b) => a.createdAt - b.createdAt);
  } catch (error) {
    console.error(error);
    setStatus('No he podido leer las firmas guardadas en este navegador. Puedes añadir una firma para esta sesión.');
    state.signatures = [];
  }
  if (!state.selectedSignatureId && state.signatures.length) {
    state.selectedSignatureId = state.signatures[0].id;
  }
  renderSignatures();
}

function renderSignatures() {
  els.signatureList.innerHTML = '';
  els.noSignatures.hidden = state.signatures.length > 0;
  for (const signature of state.signatures) {
    const card = document.createElement('div');
    card.className = 'signature-card' + (signature.id === state.selectedSignatureId ? ' selected' : '');
    card.setAttribute('role', 'button');
    card.tabIndex = 0;
    card.title = 'Elegir esta firma y hacer clic en el documento para colocarla';

    const left = document.createElement('div');
    const img = document.createElement('img');
    img.src = signature.dataUrl;
    img.alt = signature.name;
    const name = document.createElement('div');
    name.className = 'signature-name';
    name.textContent = signature.name;
    left.append(img, name);

    const remove = document.createElement('button');
    remove.className = 'icon-button';
    remove.type = 'button';
    remove.textContent = '×';
    remove.title = 'Borrar esta firma guardada';
    remove.setAttribute('aria-label', `Borrar ${signature.name}`);
    remove.addEventListener('click', async (event) => {
      event.stopPropagation();
      if (!confirm(`¿Borrar la firma guardada «${signature.name}» de este navegador?`)) return;
      await dbDelete(signature.id);
      state.signatures = state.signatures.filter((s) => s.id !== signature.id);
      state.placements = state.placements.filter((p) => p.signatureId !== signature.id);
      if (state.selectedSignatureId === signature.id) {
        state.selectedSignatureId = state.signatures[0]?.id || null;
      }
      renderSignatures();
      renderPlacements();
      updateControls();
      setStatus(`Firma «${signature.name}» borrada de este navegador.`);
    });

    card.append(left, remove);
    const choose = () => {
      state.selectedSignatureId = signature.id;
      renderSignatures();
      setStatus(state.pdfDoc
        ? `Firma «${signature.name}» elegida. Haz clic en el documento donde quieras colocarla.`
        : `Firma «${signature.name}» elegida. Ahora abre un PDF.`);
    };
    card.addEventListener('click', choose);
    card.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        choose();
      }
    });
    els.signatureList.append(card);
  }
}

function imageFileToPngDataUrl(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const maxSide = 1600;
        const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const cleaned = removeWhiteBackgroundAndTrim(canvas);
        URL.revokeObjectURL(url);
        resolve({
          dataUrl: cleaned.toDataURL('image/png'),
          width: cleaned.width,
          height: cleaned.height,
        });
      } catch (error) {
        URL.revokeObjectURL(url);
        reject(error);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('No se pudo leer la imagen.'));
    };
    img.src = url;
  });
}

function removeWhiteBackgroundAndTrim(canvas) {
  const ctx = canvas.getContext('2d');
  const { width, height } = canvas;
  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;
  const cornerIsWhite = (x, y) => {
    const i = (y * width + x) * 4;
    return data[i] > 235 && data[i + 1] > 235 && data[i + 2] > 235;
  };
  const whiteCorners = [cornerIsWhite(0, 0), cornerIsWhite(width - 1, 0), cornerIsWhite(0, height - 1), cornerIsWhite(width - 1, height - 1)]
    .filter(Boolean).length;
  if (whiteCorners >= 3) {
    for (let i = 0; i < data.length; i += 4) {
      const minChannel = Math.min(data[i], data[i + 1], data[i + 2]);
      if (minChannel > 245) data[i + 3] = 0;
      else if (minChannel > 215) data[i + 3] = Math.round(data[i + 3] * (245 - minChannel) / 30);
    }
    ctx.putImageData(imageData, 0, 0);
  }
  // Recortar márgenes transparentes, dejando un pequeño aire.
  let minX = width, minY = height, maxX = -1, maxY = -1;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (data[(y * width + x) * 4 + 3] > 12) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return canvas;
  const pad = 8;
  minX = Math.max(0, minX - pad); minY = Math.max(0, minY - pad);
  maxX = Math.min(width - 1, maxX + pad); maxY = Math.min(height - 1, maxY + pad);
  const trimmed = document.createElement('canvas');
  trimmed.width = maxX - minX + 1;
  trimmed.height = maxY - minY + 1;
  trimmed.getContext('2d').drawImage(canvas, minX, minY, trimmed.width, trimmed.height, 0, 0, trimmed.width, trimmed.height);
  return trimmed;
}

els.signatureInput.addEventListener('change', async () => {
  const file = els.signatureInput.files[0];
  els.signatureInput.value = '';
  if (!file) return;
  try {
    const image = await imageFileToPngDataUrl(file);
    const baseName = file.name.replace(/\.[^.]+$/, '').trim() || 'Mi firma';
    const name = prompt('Nombre para esta firma guardada:', baseName);
    if (name === null) return;
    const signature = {
      id: uid(),
      name: name.trim() || baseName,
      dataUrl: image.dataUrl,
      width: image.width,
      height: image.height,
      createdAt: Date.now(),
    };
    await dbPut(signature);
    state.signatures.push(signature);
    state.selectedSignatureId = signature.id;
    renderSignatures();
    setStatus(`Firma «${signature.name}» guardada en este navegador. ${state.pdfDoc ? 'Haz clic en el documento para colocarla.' : 'Ahora abre un PDF.'}`);
  } catch (error) {
    console.error(error);
    setStatus('No he podido añadir esa imagen. Prueba con un PNG o JPG de tu firma escaneada.');
  }
});

els.exportSignatures.addEventListener('click', () => {
  if (!state.signatures.length) {
    setStatus('No hay firmas guardadas para exportar.');
    return;
  }
  const blob = new Blob([JSON.stringify({ app: 'firmar-pdf', version: 1, signatures: state.signatures }, null, 2)], { type: 'application/json' });
  downloadBlob(blob, 'mis-firmas-firmar-pdf.json');
  setStatus('Copia de tus firmas descargada. Guárdala en un sitio seguro: contiene las imágenes de tus firmas.');
});

els.importInput.addEventListener('change', async () => {
  const file = els.importInput.files[0];
  els.importInput.value = '';
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    const signatures = Array.isArray(data.signatures) ? data.signatures : [];
    let imported = 0;
    for (const item of signatures) {
      if (!item || typeof item.dataUrl !== 'string' || !item.dataUrl.startsWith('data:image/png')) continue;
      const signature = {
        id: uid(),
        name: String(item.name || 'Firma importada'),
        dataUrl: item.dataUrl,
        width: Number(item.width) || 600,
        height: Number(item.height) || 200,
        createdAt: Date.now() + imported,
      };
      await dbPut(signature);
      state.signatures.push(signature);
      imported += 1;
    }
    if (imported) state.selectedSignatureId = state.signatures[state.signatures.length - 1].id;
    renderSignatures();
    setStatus(imported ? `He importado ${imported} firma${imported === 1 ? '' : 's'} a este navegador.` : 'Ese fichero no contiene firmas de firmar-pdf.');
  } catch (error) {
    console.error(error);
    setStatus('No he podido importar ese fichero.');
  }
});

// ---------- PDF: abrir y mostrar ----------
async function openPdf(file) {
  if (!file) return;
  try {
    setStatus('Abriendo el PDF…');
    const bytes = new Uint8Array(await file.arrayBuffer());
    const loadingTask = pdfjsLib.getDocument({ data: bytes.slice() });
    state.pdfDoc = await loadingTask.promise;
    state.pdfBytes = bytes;
    state.pdfFileName = file.name;
    state.pageNumber = 1;
    state.placements = [];
    state.selectedPlacementId = null;
    state.digitalPlacement = null;
    state.digitalSelected = false;
    els.pdfName.textContent = `${file.name} · ${state.pdfDoc.numPages} página${state.pdfDoc.numPages === 1 ? '' : 's'}`;
    await renderPage();
    updateControls();
    setStatus(selectedSignature()
      ? 'Documento abierto. Haz clic donde quieras colocar la firma elegida.'
      : 'Documento abierto. Añade o elige una firma de tampón, o firma con certificado.');
  } catch (error) {
    console.error(error);
    setStatus('No he podido abrir ese PDF. Si tiene contraseña, quítasela primero en tu lector habitual.');
  }
}

els.pdfInput.addEventListener('change', () => {
  openPdf(els.pdfInput.files[0]);
  els.pdfInput.value = '';
});

for (const eventName of ['dragenter', 'dragover']) {
  els.pageWrap.addEventListener(eventName, (event) => {
    event.preventDefault();
    els.pageWrap.classList.add('dragging');
  });
}
for (const eventName of ['dragleave', 'drop']) {
  els.pageWrap.addEventListener(eventName, (event) => {
    event.preventDefault();
    els.pageWrap.classList.remove('dragging');
  });
}
els.pageWrap.addEventListener('drop', (event) => {
  const file = [...event.dataTransfer.files].find((f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf'));
  if (file) openPdf(file);
  else setStatus('Eso no parece un PDF. Arrastra un fichero PDF.');
});

async function renderPage() {
  if (!state.pdfDoc) return;
  if (state.renderTask) {
    try { state.renderTask.cancel(); } catch { /* sin importancia */ }
  }
  const page = await state.pdfDoc.getPage(state.pageNumber);
  const baseViewport = page.getViewport({ scale: 1 });
  const availableWidth = Math.min(940, Math.max(320, els.pageWrap.clientWidth - 32));
  const scale = availableWidth / baseViewport.width;
  const viewport = page.getViewport({ scale });
  state.viewport = viewport;

  const outputScale = window.devicePixelRatio || 1;
  els.canvas.width = Math.floor(viewport.width * outputScale);
  els.canvas.height = Math.floor(viewport.height * outputScale);
  els.canvas.style.width = `${Math.floor(viewport.width)}px`;
  els.canvas.style.height = `${Math.floor(viewport.height)}px`;
  els.canvas.hidden = false;
  els.emptyState.hidden = true;

  const context = els.canvas.getContext('2d');
  context.setTransform(outputScale, 0, 0, outputScale, 0, 0);
  state.renderTask = page.render({ canvasContext: context, viewport });
  try {
    await state.renderTask.promise;
  } catch (error) {
    if (error?.name !== 'RenderingCancelledException') throw error;
    return;
  }

  positionOverlay();
  renderPlacements();
  els.pageInfo.textContent = `Página ${state.pageNumber} de ${state.pdfDoc.numPages}`;
  els.prevPage.disabled = state.pageNumber <= 1;
  els.nextPage.disabled = state.pageNumber >= state.pdfDoc.numPages;
}

function positionOverlay() {
  if (!state.viewport) return;
  const canvasRect = els.canvas.getBoundingClientRect();
  const wrapRect = els.pageWrap.getBoundingClientRect();
  els.overlay.hidden = false;
  els.overlay.style.left = `${canvasRect.left - wrapRect.left + els.pageWrap.scrollLeft}px`;
  els.overlay.style.top = `${canvasRect.top - wrapRect.top + els.pageWrap.scrollTop}px`;
  els.overlay.style.width = `${canvasRect.width}px`;
  els.overlay.style.height = `${canvasRect.height}px`;
}

window.addEventListener('resize', () => {
  if (state.pdfDoc) renderPage();
});

els.prevPage.addEventListener('click', async () => {
  if (state.pageNumber > 1) {
    state.pageNumber -= 1;
    state.selectedPlacementId = null;
    await renderPage();
    updateControls();
  }
});

els.nextPage.addEventListener('click', async () => {
  if (state.pdfDoc && state.pageNumber < state.pdfDoc.numPages) {
    state.pageNumber += 1;
    state.selectedPlacementId = null;
    await renderPage();
    updateControls();
  }
});

// ---------- Colocar firmas de tampón ----------
function placementHeightFraction(placement) {
  const signature = state.signatures.find((s) => s.id === placement.signatureId);
  if (!signature || !state.viewport) return placement.width * 0.35;
  const aspect = signature.height / signature.width;
  return placement.width * aspect * (state.viewport.width / state.viewport.height);
}

function digitalHeightFraction() {
  if (!state.digitalPlacement || !state.viewport) return 0.09;
  return state.digitalPlacement.width * (70 / 260) * (state.viewport.width / state.viewport.height);
}

function renderPlacements() {
  els.overlay.innerHTML = '';
  if (!state.pdfDoc) return;
  if (state.digitalPlacement && state.digitalPlacement.page === state.pageNumber) {
    const element = document.createElement('div');
    element.className = 'placement digital' + (state.digitalSelected ? ' selected' : '');
    element.style.left = `${state.digitalPlacement.x * 100}%`;
    element.style.top = `${state.digitalPlacement.y * 100}%`;
    element.style.width = `${state.digitalPlacement.width * 100}%`;
    element.style.height = `${digitalHeightFraction() * 100}%`;
    element.textContent = 'Firma digital · se verá aquí';
    element.addEventListener('pointerdown', startDragDigital);
    els.overlay.append(element);
  }
  for (const placement of state.placements.filter((p) => p.page === state.pageNumber)) {
    const signature = state.signatures.find((s) => s.id === placement.signatureId);
    if (!signature) continue;
    const element = document.createElement('div');
    element.className = 'placement' + (placement.id === state.selectedPlacementId ? ' selected' : '');
    element.style.left = `${placement.x * 100}%`;
    element.style.top = `${placement.y * 100}%`;
    element.style.width = `${placement.width * 100}%`;
    element.style.height = `${placementHeightFraction(placement) * 100}%`;
    const img = document.createElement('img');
    img.src = signature.dataUrl;
    img.alt = signature.name;
    element.append(img);
    element.addEventListener('pointerdown', (event) => startDrag(event, placement));
    els.overlay.append(element);
  }
}

els.overlay.addEventListener('pointerdown', (event) => {
  if (event.target !== els.overlay) return;
  const signature = selectedSignature();
  if (!signature) {
    setStatus('Primero añade o elige una firma de tampón.');
    return;
  }
  const rect = els.overlay.getBoundingClientRect();
  const width = 0.28;
  const placement = {
    id: uid(),
    signatureId: signature.id,
    page: state.pageNumber,
    x: clamp((event.clientX - rect.left) / rect.width - width / 2, 0, 1 - width),
    y: 0,
    width,
  };
  placement.y = clamp((event.clientY - rect.top) / rect.height - placementHeightFraction(placement) / 2, 0, 1 - placementHeightFraction(placement));
  state.placements.push(placement);
  state.selectedPlacementId = placement.id;
  state.digitalSelected = false;
  renderPlacements();
  updateControls();
  setStatus('Firma colocada. Arrástrala, ajusta su tamaño y pulsa «Aceptar colocación» cuando esté en su sitio.');
});

function startDrag(event, placement) {
  event.preventDefault();
  event.stopPropagation();
  state.selectedPlacementId = placement.id;
  state.digitalSelected = false;
  renderPlacements();
  updateControls();
  const rect = els.overlay.getBoundingClientRect();
  const startX = event.clientX;
  const startY = event.clientY;
  const originalX = placement.x;
  const originalY = placement.y;
  const move = (moveEvent) => {
    placement.x = clamp(originalX + (moveEvent.clientX - startX) / rect.width, 0, 1 - placement.width);
    placement.y = clamp(originalY + (moveEvent.clientY - startY) / rect.height, 0, 1 - placementHeightFraction(placement));
    renderPlacements();
  };
  const up = () => {
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
  };
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
}

function startDragDigital(event) {
  event.preventDefault();
  event.stopPropagation();
  state.digitalSelected = true;
  state.selectedPlacementId = null;
  renderPlacements();
  updateControls();
  const rect = els.overlay.getBoundingClientRect();
  const startX = event.clientX;
  const startY = event.clientY;
  const originalX = state.digitalPlacement.x;
  const originalY = state.digitalPlacement.y;
  const move = (moveEvent) => {
    state.digitalPlacement.x = clamp(originalX + (moveEvent.clientX - startX) / rect.width, 0, 1 - state.digitalPlacement.width);
    state.digitalPlacement.y = clamp(originalY + (moveEvent.clientY - startY) / rect.height, 0, 1 - digitalHeightFraction());
    renderPlacements();
  };
  const up = () => {
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
  };
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
}

els.placeDigital.addEventListener('click', async () => {
  if (!state.pdfDoc) {
    setStatus('Primero abre un PDF. Sin documento, la firma digital de prueba va al final de su única página.');
    return;
  }
  state.pageNumber = state.pdfDoc.numPages;
  await renderPage();
  if (!state.digitalPlacement) {
    state.digitalPlacement = { page: state.pageNumber, x: 0.07, y: 0.86, width: 0.44 };
    state.digitalPlacement.y = clamp(state.digitalPlacement.y, 0, 1 - digitalHeightFraction());
  } else {
    state.digitalPlacement.page = state.pageNumber;
  }
  state.digitalSelected = true;
  state.selectedPlacementId = null;
  renderPlacements();
  updateControls();
  document.querySelectorAll('.menu.open').forEach((m) => m.classList.remove('open'));
  setStatus('Recuadro de la firma digital en la última página. Arrástralo a su sitio, ajusta su tamaño si hace falta y pulsa «Aceptar». Después firma con certificado.');
});

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

els.sizeRange.addEventListener('input', () => {
  if (state.digitalSelected && state.digitalPlacement) {
    state.digitalPlacement.width = Number(els.sizeRange.value) / 100;
    state.digitalPlacement.x = clamp(state.digitalPlacement.x, 0, 1 - state.digitalPlacement.width);
    state.digitalPlacement.y = clamp(state.digitalPlacement.y, 0, 1 - digitalHeightFraction());
    renderPlacements();
    return;
  }
  const placement = selectedPlacement();
  if (!placement) return;
  placement.width = Number(els.sizeRange.value) / 100;
  placement.x = clamp(placement.x, 0, 1 - placement.width);
  placement.y = clamp(placement.y, 0, 1 - placementHeightFraction(placement));
  renderPlacements();
});

els.acceptPlacement.addEventListener('click', () => {
  if (state.digitalSelected) {
    state.digitalSelected = false;
    renderPlacements();
    updateControls();
    setStatus('Sitio de la firma digital aceptado. Cuando firmes con certificado, aparecerá en ese recuadro.');
    return;
  }
  if (!selectedPlacement()) return;
  state.selectedPlacementId = null;
  renderPlacements();
  updateControls();
  setStatus('Colocación aceptada. Puedes colocar otra firma, cambiar de página o descargar el PDF.');
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && (selectedPlacement() || state.digitalSelected) && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName || '')) {
    els.acceptPlacement.click();
  }
});

els.deletePlacement.addEventListener('click', () => {
  if (state.digitalSelected && state.digitalPlacement) {
    state.digitalPlacement = null;
    state.digitalSelected = false;
    renderPlacements();
    updateControls();
    setStatus('Recuadro de la firma digital quitado. Si firmas con certificado, irá al final de la última página.');
    return;
  }
  const placement = selectedPlacement();
  if (!placement) return;
  state.placements = state.placements.filter((p) => p.id !== placement.id);
  state.selectedPlacementId = null;
  renderPlacements();
  updateControls();
  setStatus('Firma quitada del documento. Sigue guardada en tu lista.');
});

els.duplicatePlacement.addEventListener('click', () => {
  const placement = selectedPlacement();
  if (!placement) return;
  const copy = {
    ...placement,
    id: uid(),
    x: clamp(placement.x + 0.03, 0, 1 - placement.width),
    y: clamp(placement.y + 0.03, 0, 1 - placementHeightFraction(placement)),
  };
  state.placements.push(copy);
  state.selectedPlacementId = copy.id;
  renderPlacements();
  updateControls();
  setStatus('Firma duplicada en esta página. Arrástrala a su sitio.');
});

function updateControls() {
  const placement = selectedPlacement();
  els.sizeRange.disabled = !placement;
  if (placement) els.sizeRange.value = String(Math.round(placement.width * 100));
  els.acceptPlacement.disabled = !(placement || digital);
  els.duplicatePlacement.disabled = !placement;
  els.deletePlacement.disabled = !placement;
  els.downloadStamped.disabled = !(state.pdfDoc && state.placements.length);
}

// ---------- Generar el PDF con tampón ----------
function dataUrlToBytes(dataUrl) {
  const base64 = dataUrl.split(',')[1];
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function buildStampedPdfBytes() {
  const { PDFDocument, degrees } = window.PDFLib;
  const pdfDoc = await PDFDocument.load(state.pdfBytes.slice());
  const pages = pdfDoc.getPages();
  const embedded = new Map();

  for (const placement of state.placements) {
    const signature = state.signatures.find((s) => s.id === placement.signatureId);
    if (!signature) continue;
    if (!embedded.has(signature.id)) {
      embedded.set(signature.id, await pdfDoc.embedPng(dataUrlToBytes(signature.dataUrl)));
    }
    const image = embedded.get(signature.id);
    const page = pages[placement.page - 1];
    const { width: pageWidth, height: pageHeight } = page.getSize();
    const rotation = ((page.getRotation().angle % 360) + 360) % 360;
    const displayedWidth = rotation === 90 || rotation === 270 ? pageHeight : pageWidth;
    const displayedHeight = rotation === 90 || rotation === 270 ? pageWidth : pageHeight;
    const drawWidth = placement.width * displayedWidth;
    const drawHeight = drawWidth * (signature.height / signature.width);
    const displayedX = placement.x * displayedWidth;
    const displayedTop = placement.y * displayedHeight;

    // Convertir el rectángulo visible (origen arriba a la izquierda, página ya girada)
    // a coordenadas PDF sin girar (origen abajo a la izquierda).
    let x;
    let y;
    if (rotation === 0) {
      x = displayedX;
      y = pageHeight - displayedTop - drawHeight;
    } else if (rotation === 90) {
      x = displayedTop;
      y = displayedX;
    } else if (rotation === 180) {
      x = pageWidth - displayedX - drawWidth;
      y = displayedTop;
    } else { // 270
      x = pageWidth - displayedTop - drawHeight;
      y = pageHeight - displayedX - drawWidth;
    }

    page.drawImage(image, {
      x,
      y,
      width: drawWidth,
      height: drawHeight,
      rotate: degrees(rotation),
    });
  }
  return pdfDoc.save();
}

function outputName(suffix) {
  const base = (state.pdfFileName || 'documento.pdf').replace(/\.pdf$/i, '');
  return `${base}-${suffix}.pdf`;
}

function downloadBlob(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

els.downloadStamped.addEventListener('click', async () => {
  try {
    setStatus('Preparando el PDF con tu firma de tampón…');
    const bytes = await buildStampedPdfBytes();
    downloadBlob(new Blob([bytes], { type: 'application/pdf' }), outputName('firmado'));
    setStatus('PDF descargado con tu firma de tampón. Ábrelo y comprueba que ha quedado donde querías.');
  } catch (error) {
    console.error(error);
    setStatus('No he podido generar el PDF firmado. Si el documento tiene contraseña o está dañado, prueba con otra copia.');
  }
});

// ---------- Firma con certificado mediante AutoFirma ----------
function bytesToBase64(bytes) {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function showDownload(bytes, fileName, message) {
  els.downloadArea.innerHTML = '';
  const blob = new Blob([bytes], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.className = 'button primary';
  link.href = url;
  link.download = fileName;
  link.textContent = `Descargar ${fileName}`;
  els.downloadArea.append(link);
  setStatus(message);
}

async function digitalRectInPdfPoints() {
  const placement = state.digitalPlacement;
  const page = await state.pdfDoc.getPage(placement.page);
  const viewport = page.getViewport({ scale: 1 });
  const rotation = ((page.rotate % 360) + 360) % 360;
  const displayedWidth = viewport.width;
  const displayedHeight = viewport.height;
  const pageWidth = rotation === 90 || rotation === 270 ? displayedHeight : displayedWidth;
  const pageHeight = rotation === 90 || rotation === 270 ? displayedWidth : displayedHeight;
  const drawWidth = placement.width * displayedWidth;
  const drawHeight = drawWidth * (70 / 260);
  const displayedX = placement.x * displayedWidth;
  const displayedTop = placement.y * displayedHeight;
  let x;
  let y;
  if (rotation === 0) {
    x = displayedX;
    y = pageHeight - displayedTop - drawHeight;
  } else if (rotation === 90) {
    x = displayedTop;
    y = displayedX;
  } else if (rotation === 180) {
    x = pageWidth - displayedX - drawWidth;
    y = displayedTop;
  } else {
    x = pageWidth - displayedTop - drawHeight;
    y = pageHeight - displayedX - drawWidth;
  }
  const rectWidth = rotation === 90 || rotation === 270 ? drawHeight : drawWidth;
  const rectHeight = rotation === 90 || rotation === 270 ? drawWidth : drawHeight;
  return {
    page: placement.page,
    lowerLeftX: x,
    lowerLeftY: y,
    upperRightX: x + rectWidth,
    upperRightY: y + rectHeight,
  };
}

els.signCertificate.addEventListener('click', async () => {
  els.downloadArea.innerHTML = '';
  try {
    let bytes;
    let fileName;
    if (state.pdfDoc) {
      bytes = state.placements.length ? await buildStampedPdfBytes() : state.pdfBytes;
      fileName = outputName('firmado-con-certificado');
      setStatus(state.placements.length
        ? 'He incluido tus firmas de tampón. Abriendo AutoFirma: elige tu certificado en su ventana. Recuerda: la firma digital no se ve en la vista previa; aparecerá al final de la última página del PDF firmado…'
        : 'Abriendo AutoFirma: elige tu certificado en su ventana. Recuerda: la firma digital no se ve en la vista previa; aparecerá al final de la última página del PDF firmado…');
    } else {
      bytes = dataUrlToBytes(`data:application/pdf;base64,${TEST_PDF_B64}`);
      fileName = 'documento-de-prueba-firmado.pdf';
      setStatus('Firmando el documento de prueba. Abriendo AutoFirma: elige tu certificado en su ventana…');
    }

    let signaturePage = state.pdfDoc ? state.pdfDoc.numPages : 1;
    let lowerLeftX = 40;
    let lowerLeftY = 40;
    let upperRightX = 300;
    let upperRightY = 110;
    if (state.pdfDoc && state.digitalPlacement) {
      const rect = await digitalRectInPdfPoints();
      signaturePage = rect.page;
      lowerLeftX = Math.round(rect.lowerLeftX);
      lowerLeftY = Math.round(rect.lowerLeftY);
      upperRightX = Math.round(rect.upperRightX);
      upperRightY = Math.round(rect.upperRightY);
    }
    const params = [
      'mode=implicit',
      'signingReason=Firmado con firmar-pdf',
      `signaturePage=${signaturePage}`,
      `signaturePositionOnPageLowerLeftX=${lowerLeftX}`,
      `signaturePositionOnPageLowerLeftY=${lowerLeftY}`,
      `signaturePositionOnPageUpperRightX=${upperRightX}`,
      `signaturePositionOnPageUpperRightY=${upperRightY}`,
      'layer2Text=Firmado por $$SUBJECTCN$$ el $$SIGNDATE=dd/MM/yyyy$$',
    ].join('\n');

    window.AutoScript.setAppName('firmar-pdf');
    window.AutoScript.cargarAppAfirma();
    window.AutoScript.sign(
      bytesToBase64(bytes),
      'SHA256withRSA',
      'PAdES',
      params,
      (signedBase64) => {
        const signedBytes = dataUrlToBytes(`data:application/pdf;base64,${signedBase64}`);
        showDownload(signedBytes, fileName, 'Documento firmado con certificado. Descárgalo y guárdalo donde lo necesites.');
      },
      (errorType, errorMessage) => {
        console.error(errorType, errorMessage);
        setStatus('AutoFirma no ha podido firmar. Comprueba que AutoFirma está instalado y actualizado, y vuelve a intentarlo. Si el problema sigue, copia el mensaje de error de la consola sin incluir tu certificado ni tu PIN.');
      },
    );
  } catch (error) {
    console.error(error);
    setStatus('No he podido preparar el documento para AutoFirma.');
  }
});

loadSignatures();
updateControls();


// Menús de la barra superior: se abren al pasar el ratón y también con clic (pantallas táctiles).
for (const menu of document.querySelectorAll('.menu')) {
  const button = menu.querySelector('.menu-button');
  button.addEventListener('click', () => {
    const wasOpen = menu.classList.contains('open');
    document.querySelectorAll('.menu.open').forEach((m) => m.classList.remove('open'));
    if (!wasOpen) {
      menu.classList.add('open');
      const panel = menu.querySelector('.menu-panel');
      const rect = button.getBoundingClientRect();
      panel.style.top = `${rect.bottom + 8}px`;
      panel.style.left = `${Math.max(8, Math.min(rect.left, window.innerWidth - panel.offsetWidth - 8))}px`;
    }
  });
}
document.addEventListener('click', (event) => {
  if (!event.target.closest('.menu')) {
    document.querySelectorAll('.menu.open').forEach((m) => m.classList.remove('open'));
  }
});
