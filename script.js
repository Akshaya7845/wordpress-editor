class Editor {
  constructor(editorId) {
    this.editor = document.getElementById(editorId);
    this.toolbar = document.getElementById("toolbar");
    this.autoSaveKey = "editorContent_v2";
    this.autoSaveIntervalMs = 5000;
    this.saveTimer = null;
    this.init();
  }

  init() {
    this.createToolbar();
    this.loadFromLocalStorage();
    this.addEventListeners();
    this.initAutoSave();
    this.applyThemeFromStorage();
  }

  createToolbar() {
    const create = (tag, props = {}, children = []) => {
      const el = document.createElement(tag);
      Object.entries(props).forEach(([k, v]) => {
        if (k === "text") el.textContent = v;
        else el.setAttribute(k, v);
      });
      children.forEach(c => el.appendChild(c));
      return el;
    };
    const fonts = ["Segoe UI", "Arial", "Georgia", "Times New Roman", "Verdana"];
    const fontSelect = create("select", { id: "fontFamilySelect" });
    fonts.forEach(f => {
      const opt = document.createElement("option");
      opt.value = f;
      opt.text = f;
      fontSelect.appendChild(opt);
    });
    fontSelect.addEventListener("change", (e) => document.execCommand("fontName", false, e.target.value));
    this.toolbar.appendChild(fontSelect);
    const sizeSelect = create("select", { id: "fontSizeSelect" });
    [12, 14, 16, 18, 20, 24, 28, 32].forEach(sz => {
      const opt = document.createElement("option");
      opt.value = sz;
      opt.text = `${sz}px`;
      sizeSelect.appendChild(opt);
    });
    sizeSelect.addEventListener("change", e => {
      const size = e.target.value;
      const selection = window.getSelection();
      if (selection && selection.rangeCount > 0 && selection.toString().length > 0) {
        document.execCommand("insertHTML", false, `<span style="font-size:${size}px">${selection.toString()}</span>`);
      } else {
        document.execCommand("insertHTML", false, `<span style="font-size:${size}px">\u200B</span>`);
      }
    });
    this.toolbar.appendChild(sizeSelect);

    const headingSelect = create("select", { id: "headingSelect" });
    ["Normal", "H1", "H2", "H3"].forEach(h => {
      const opt = document.createElement("option");
      opt.value = h.toLowerCase();
      opt.text = h;
      headingSelect.appendChild(opt);
    });
    headingSelect.addEventListener("change", (e) => {
      const val = e.target.value;
      if (val === "normal") document.execCommand("formatBlock", false, "p");
      else document.execCommand("formatBlock", false, val);
    });
    this.toolbar.appendChild(headingSelect);
    ["justifyLeft", "justifyCenter", "justifyRight", "justifyFull"].forEach(cmd => {
      const btn = create("button", { class: "tool-btn", "data-cmd": cmd, text: cmd.replace("justify", "") });
      btn.addEventListener("click", () => document.execCommand(cmd, false, null));
      this.toolbar.appendChild(btn);
    });

    ["bold", "italic", "underline"].forEach(cmd => {
      const btn = create("button", { class: "tool-btn", "data-cmd": cmd, text: cmd[0].toUpperCase() });
      btn.addEventListener("click", () => document.execCommand(cmd, false, null));
      this.toolbar.appendChild(btn);
    });

    const colorInput = create("input", { type: "color", id: "textColor", title: "Text color" });
    colorInput.addEventListener("input", (e) => document.execCommand("foreColor", false, e.target.value));
    this.toolbar.appendChild(colorInput);

    const bgInput = create("input", { type: "color", id: "bgColor", title: "Highlight color" });
    bgInput.addEventListener("input", (e) => document.execCommand("hiliteColor", false, e.target.value));
    this.toolbar.appendChild(bgInput);

    const listButtons = [
      { cmd: "insertUnorderedList", label: "• List" },
      { cmd: "insertOrderedList", label: "1. List" },
      { cmd: "outdent", label: "←" },
      { cmd: "indent", label: "→" },
    ];
    listButtons.forEach(b => {
      const btn = create("button", { class: "tool-btn", "data-cmd": b.cmd, text: b.label });
      btn.addEventListener("click", () => document.execCommand(b.cmd, false, null));
      this.toolbar.appendChild(btn);
    });
    const linkBtn = create("button", { class: "tool-btn", text: "Link" });
    linkBtn.addEventListener("click", () => {
      const url = prompt("Enter URL (include http(s)://):");
      if (url) document.execCommand("createLink", false, url);
    });
    this.toolbar.appendChild(linkBtn);

    const imgBtn = create("button", { class: "tool-btn", text: "Image (URL)" });
    imgBtn.addEventListener("click", () => {
      const url = prompt("Enter image URL:");
      if (url) document.execCommand("insertImage", false, url);
    });
    this.toolbar.appendChild(imgBtn);
    const imgLocalBtn = create("button", { class: "tool-btn", text: "Image (Upload)" });
    imgLocalBtn.addEventListener("click", () => {
      const fileInput = document.getElementById("imageFileInput");
      if (fileInput) fileInput.click();
    });
    this.toolbar.appendChild(imgLocalBtn);

    const tableBtn = create("button", { class: "tool-btn", text: "Insert Table" });
    tableBtn.addEventListener("click", () => {
      const rows = parseInt(prompt("Rows:", "2"), 10);
      const cols = parseInt(prompt("Columns:", "2"), 10);
      if (rows > 0 && cols > 0) {
        let tbl = "<table class='inserted-table' border='1' style='border-collapse:collapse; width:100%'>";
        for (let r = 0; r < rows; r++) {
          tbl += "<tr>";
          for (let c = 0; c < cols; c++) tbl += "<td>&nbsp;</td>";
          tbl += "</tr>";
        }
        tbl += "</table><p></p>";
        document.execCommand("insertHTML", false, tbl);
      }
    });
    this.toolbar.appendChild(tableBtn);

    const pageBreakBtn = create("button", { class: "tool-btn", text: "Insert Page Break" });
    pageBreakBtn.addEventListener("click", () => {
      const pb = "<div class='page-break' contenteditable='false'></div><p></p>";
      document.execCommand("insertHTML", false, pb);
    });
    this.toolbar.appendChild(pageBreakBtn);

    const clearBtn = create("button", { class: "tool-btn", text: "Clear Formatting" });
    clearBtn.addEventListener("click", () => this.clearFormatting());
    this.toolbar.appendChild(clearBtn);

    const resetBtn = create("button", { class: "tool-btn", text: "Reset" });
    resetBtn.addEventListener("click", () => {
      if (confirm("Reset the editor? This will clear saved content.")) {
        localStorage.removeItem(this.autoSaveKey);
        this.editor.innerHTML = "<h1>Start writing your content here...</h1>";
        this.showStatus("Reset");
      }
    });
    this.toolbar.appendChild(resetBtn);

    const copyPlain = create("button", { class: "tool-btn", text: "Copy Plain" });
    copyPlain.addEventListener("click", () => this.copyPlain());
    this.toolbar.appendChild(copyPlain);

    const copyHTML = create("button", { class: "tool-btn", text: "Copy HTML" });
    copyHTML.addEventListener("click", () => this.copyHTML());
    this.toolbar.appendChild(copyHTML);

    const findReplaceBtn = create("button", { class: "tool-btn", text: "Find/Replace" });
    findReplaceBtn.addEventListener("click", () => this.findReplace());
    this.toolbar.appendChild(findReplaceBtn);
    const themeBtn = create("button", { id: "themeToggle", class: "tool-btn", text: "Toggle Theme" });
    themeBtn.addEventListener("click", () => this.toggleTheme());
    this.toolbar.appendChild(themeBtn);
    const status = create("span", { id: "autosaveStatus", style: "margin-left:12px;font-weight:600" });
    status.textContent = "Saved";
    this.toolbar.appendChild(status);

    const previewBtn = create("button", { id: "previewBtn", class: "tool-btn", text: "Preview" });
    previewBtn.addEventListener("click", () => Exporter.previewContent());
    this.toolbar.appendChild(previewBtn);
  }

  addEventListeners() {
    this.editor.addEventListener("input", () => this.scheduleAutoSave());
    const fileInput = document.getElementById("imageFileInput");
    if (fileInput) {
      fileInput.addEventListener("change", (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
          document.execCommand("insertImage", false, ev.target.result);
        };
        reader.readAsDataURL(file);
        fileInput.value = "";
      });
    }
    const exportDocBtn = document.getElementById("exportDocBtn");
    const exportPdfBtn = document.getElementById("exportPdfBtn");
    const copyPlainTextBtn = document.getElementById("copyPlainTextBtn");
    const copyHTMLBtn = document.getElementById("copyHTMLBtn");
    const resetContentBtn = document.getElementById("resetContentBtn");
    const clearFormattingBtn = document.getElementById("clearFormattingBtn");

    if (exportDocBtn) exportDocBtn.addEventListener("click", () => Exporter.exportAsWord());
    if (exportPdfBtn) exportPdfBtn.addEventListener("click", () => Exporter.exportAsPDF());
    if (copyPlainTextBtn) copyPlainTextBtn.addEventListener("click", () => this.copyPlain());
    if (copyHTMLBtn) copyHTMLBtn.addEventListener("click", () => this.copyHTML());
    if (resetContentBtn) resetContentBtn.addEventListener("click", () => {
      localStorage.removeItem(this.autoSaveKey);
      this.editor.innerHTML = "<h1>Start writing your content here...</h1>";
      this.showStatus("Reset");
    });
    if (clearFormattingBtn) clearFormattingBtn.addEventListener("click", () => this.clearFormatting());
  }
  initAutoSave() {
    this.scheduleAutoSave(true);
    setInterval(() => this.saveToLocalStorage(), this.autoSaveIntervalMs);
  }

  scheduleAutoSave(immediate = false) {
    this.showStatus("Saving...");
    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => {
      this.saveToLocalStorage();
      this.showStatus("Saved");
    }, immediate ? 0 : 700);
  }

  saveToLocalStorage() {
    try {
      localStorage.setItem(this.autoSaveKey, this.editor.innerHTML);
    } catch (e) {
      console.warn("Auto-save failed", e);
    }
  }

  loadFromLocalStorage() {
    const saved = localStorage.getItem(this.autoSaveKey);
    if (saved) this.editor.innerHTML = saved;
  }

  showStatus(text) {
    const s = document.getElementById("autosaveStatus");
    if (s) s.textContent = text;
  }

  copyPlain() {
    const text = this.editor.innerText;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).then(() => alert("Plain text copied"));
    } else {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      alert("Plain text copied");
    }
  }

  copyHTML() {
    const html = this.editor.innerHTML;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(html).then(() => alert("HTML copied to clipboard"));
    } else {
      const ta = document.createElement("textarea");
      ta.value = html;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      alert("HTML copied to clipboard");
    }
  }

  clearFormatting() {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && sel.toString().trim().length > 0) {
      const txt = sel.toString();
      document.execCommand("insertText", false, txt);
    } else {
      const text = this.editor.innerText;
      const parts = text.split(/\n{2,}/).map(p => `<p>${p.replace(/\n/g, "<br>")}</p>`).join("");
      this.editor.innerHTML = parts;
    }
    this.scheduleAutoSave();
    this.showStatus("Cleared formatting");
  }

  findReplace() {
    const find = prompt("Find (text):");
    if (find === null || find === "") return;
    const replace = prompt("Replace with (leave blank to remove):", "");
    if (replace === null) return;

    const html = this.editor.innerHTML;
    const esc = find.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(esc, "g");
    this.editor.innerHTML = html.replace(re, replace);
    this.scheduleAutoSave();
    this.showStatus("Find & Replace done");
  }

  toggleTheme() {
    const cur = document.documentElement.classList.toggle("dark");
    localStorage.setItem("editorTheme", cur ? "dark" : "light");
  }

  applyThemeFromStorage() {
    const t = localStorage.getItem("editorTheme") || "light";
    if (t === "dark") document.documentElement.classList.add("dark");
    else document.documentElement.classList.remove("dark");
  }
}

class Exporter {
  static exportAsWord() {
    const content = document.getElementById("editor").innerHTML;
    const title = (document.getElementById("docTitle")?.value || "Document").replace(/[\\/:*?"<>|]/g, "");
    const author = (document.getElementById("docAuthor")?.value || "Unknown").replace(/[\\/:*?"<>|]/g, "");

    const html = `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
        <head><meta charset='utf-8'><title>${title}</title>
        <style>
          body{font-family:Segoe UI, Arial, sans-serif;}
          .page-break {page-break-after: always; break-after: page;}
        </style>
        </head>
        <body>
          <h1>${title}</h1>
          <h4>Author: ${author}</h4>
          ${content}
        </body>
      </html>`;

    const blob = new Blob(['\ufeff', html], { type: 'application/msword' });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `${title}.doc`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  static async exportAsPDF() {
  const editor = document.getElementById("editor");
  const title = (document.getElementById("docTitle")?.value || "Document").replace(/[\\/:*?"<>|]/g, "");
  const author = (document.getElementById("docAuthor")?.value || "Unknown").replace(/[\\/:*?"<>|]/g, "");

  const wrapper = document.createElement("div");
  wrapper.className = "pdf-wrapper";
  wrapper.style.background = "#ffffff";
  wrapper.style.padding = "20px";
  wrapper.style.maxWidth = "800px";
  wrapper.style.margin = "0 auto";

  wrapper.innerHTML = `
    <div class="pdf-meta" style="text-align:center; margin-bottom:20px;">
      <h1>${title}</h1>
      <h4>Author: ${author}</h4>
      <hr/>
    </div>
    <div class="pdf-content"></div>
  `;

  const clonedEditor = editor.cloneNode(true);
  wrapper.querySelector(".pdf-content").appendChild(clonedEditor);

  document.body.appendChild(wrapper);

  const opt = {
    margin: 0.5,
    filename: `${title}.pdf`,
    image: { type: 'jpeg', quality: 0.98 },
    html2canvas: { scale: 2, useCORS: true },
    jsPDF: { unit: 'in', format: 'letter', orientation: 'portrait' },
    pagebreak: { mode: ['css', 'legacy'] }
  };

  try {
    await new Promise(r => setTimeout(r, 100)); 
    await html2pdf().from(wrapper).set(opt).save();
  } catch (err) {
    console.error("PDF export failed", err);
    alert("PDF export failed: " + err.message);
  } finally {
    wrapper.remove();
  }
}


  static previewContent() {
    const content = document.getElementById("editor").innerHTML;
    const title = document.getElementById("docTitle")?.value || "Preview";
    const cssLink = document.querySelector("link[rel=stylesheet]")?.href || null;
    const preview = window.open("", "_blank");
    let head = `<meta charset="utf-8"><title>${title}</title>`;
    if (cssLink) head += `<link rel="stylesheet" href="${cssLink}">`;
    preview.document.write(`<html><head>${head}</head><body>${content}</body></html>`);
    preview.document.close();
  }
}
document.addEventListener("DOMContentLoaded", () => {
  window.editorInstance = new Editor("editor");
  const exportDocBtn = document.getElementById("exportDocBtn");
  const exportPdfBtn = document.getElementById("exportPdfBtn");
  const previewBtn = document.getElementById("previewBtn");
  if (exportDocBtn) exportDocBtn.addEventListener("click", () => Exporter.exportAsWord());
  if (exportPdfBtn) exportPdfBtn.addEventListener("click", () => Exporter.exportAsPDF());
  if (previewBtn) previewBtn.addEventListener("click", () => Exporter.previewContent());
});
