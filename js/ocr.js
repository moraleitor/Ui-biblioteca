// Reconocimiento de texto en el propio navegador (tesseract.js) + reducción de la foto.
// Así la foto no viaja pesada al servidor y funciona aunque el backend no tenga OCR.
const OCR = {
  paths: window.OCR_PATHS || {},   // sobrescribible (pruebas / uso sin internet)
  _lib: null,

  /** Reduce la foto (los celulares dan 4–12 MB) a un JPEG de máx. `max` px de lado. */
  async shrink(file, max = 1800) {
    const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(bmp, 0, 0, c.width, c.height);
    return await new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("No se pudo procesar la foto"))), "image/jpeg", 0.85));
  },

  _load() {
    if (this._lib) return this._lib;
    this._lib = new Promise((res, rej) => {
      if (window.Tesseract) return res(window.Tesseract);
      const s = document.createElement("script");
      s.src = this.paths.script || "https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js";
      s.onload = () => res(window.Tesseract);
      s.onerror = () => { this._lib = null; rej(new Error("No se pudo cargar el lector de texto")); };
      document.head.appendChild(s);
    });
    return this._lib;
  },

  /** @returns {{text:string, confidence:number}} */
  async recognize(blob, onProgress) {
    const T = await this._load();
    const opts = { logger: (m) => onProgress && m.progress != null && onProgress(m.status, m.progress) };
    ["workerPath", "corePath", "langPath"].forEach((k) => this.paths[k] && (opts[k] = this.paths[k]));
    const worker = await T.createWorker(this.paths.langs || "spa+eng", 1, opts);
    try {
      const { data } = await worker.recognize(blob);
      return { text: (data.text || "").trim(), confidence: data.confidence || 0 };
    } finally { await worker.terminate(); }
  },
};
