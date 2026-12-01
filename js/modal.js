// Ventana modal propia (reemplaza prompt/confirm del navegador).
const Modal = {
  /**
   * @param {{title:string, message?:string, icon?:string, fields?:Array, confirmText?:string,
   *          cancelText?:string, danger?:boolean}} o
   * @returns {Promise<object|true|null>} valores del formulario, true (confirmación) o null (cancelado)
   */
  open(o) {
    return new Promise((resolve) => {
      const fields = o.fields || [];
      const root = document.createElement("div");
      root.className = "modal-backdrop";
      root.innerHTML = `
        <div class="modal ${o.danger ? "danger" : ""}" role="dialog" aria-modal="true" aria-labelledby="mTitle">
          <div class="modal-head">
            <div class="modal-icon">${o.icon || (o.danger ? "🗑️" : "📖")}</div>
            <div><h2 id="mTitle">${esc(o.title)}</h2>${o.message ? `<p class="muted">${esc(o.message)}</p>` : ""}</div>
          </div>
          <form class="modal-body" novalidate>
            ${fields.map((f) => `<label for="mf-${f.name}">${esc(f.label)}${f.required ? ' <span class="req">*</span>' : ""}</label>
              ${f.multiline
                ? `<textarea id="mf-${f.name}" name="${f.name}" rows="4" maxlength="${f.maxlength || 1000}" placeholder="${esc(f.placeholder || "")}">${esc(f.value || "")}</textarea>`
                : `<input id="mf-${f.name}" name="${f.name}" maxlength="${f.maxlength || 200}" placeholder="${esc(f.placeholder || "")}" value="${esc(f.value || "")}" autocomplete="off">`}
              <div class="field-error hidden" data-err="${f.name}"></div>`).join("")}
            <div class="modal-actions">
              <button type="button" class="btn ghost" data-act="cancel">${esc(o.cancelText || "Cancelar")}</button>
              <button type="submit" class="btn ${o.danger ? "danger" : "navy"}" data-act="ok">${esc(o.confirmText || "Aceptar")}</button>
            </div>
          </form>
        </div>`;
      document.body.appendChild(root);
      requestAnimationFrame(() => root.classList.add("show"));
      const previous = document.activeElement;
      const close = (value) => {
        root.classList.remove("show");
        document.removeEventListener("keydown", onKey);
        setTimeout(() => { root.remove(); previous && previous.focus && previous.focus(); }, 160);
        resolve(value);
      };
      const onKey = (e) => { if (e.key === "Escape") close(null); };
      document.addEventListener("keydown", onKey);
      root.addEventListener("mousedown", (e) => { if (e.target === root) close(null); });
      root.querySelector('[data-act="cancel"]').onclick = () => close(null);
      root.querySelector("form").onsubmit = (e) => {
        e.preventDefault();
        const values = {}; let ok = true;
        fields.forEach((f) => {
          const el = root.querySelector(`[name="${f.name}"]`); const val = el.value.trim();
          const err = root.querySelector(`[data-err="${f.name}"]`);
          const bad = f.required && !val;
          err.textContent = bad ? "Este campo es obligatorio" : ""; err.classList.toggle("hidden", !bad);
          el.classList.toggle("invalid", bad); if (bad) ok = false;
          values[f.name] = val;
        });
        if (ok) close(fields.length ? values : true);
      };
      root.querySelectorAll("input,textarea").forEach((el) => el.addEventListener("input", () => {
        el.classList.remove("invalid");
        const err = root.querySelector(`[data-err="${el.name}"]`); err.classList.add("hidden");
      }));
      const first = root.querySelector("input,textarea") || root.querySelector('[data-act="ok"]');
      setTimeout(() => first.focus(), 50);
    });
  },
  confirm(title, message, confirmText = "Aceptar", danger = false) {
    return Modal.open({ title, message, confirmText, danger });
  },
};
