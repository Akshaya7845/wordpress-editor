class Editor {
  constructor() {
    this.editor = document.getElementById('editor');
    this.previewButton = document.getElementById('previewButton');
    this.wordCountDisplay = document.getElementById('wordCount');
    this.addEventListeners();
    this.loadContent();
    this.autoSave();
    this.updateWordCount();
  }

  apply(command, value = null) {
    document.execCommand(command, false, value);
    this.updateWordCount();
  }

  insertImageFromDevice() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = e => {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onload = ev => {
        const img = document.createElement('img');
        img.src = ev.target.result;
        this.editor.appendChild(img);
        this.saveContent();
      };
      reader.readAsDataURL(file);
    };
    input.click();
  }

  insertImageFromUrl() {
    const url = prompt("Enter image URL:");
    if (url) {
      const img = document.createElement('img');
      img.src = url;
      this.editor.appendChild(img);
      this.saveContent();
    }
  }

  insertTable() {
    const rows = parseInt(prompt("Rows?"));
    const cols = parseInt(prompt("Cols?"));
    if (!rows || !cols) return;
    const table = document.createElement('table');
    for (let i=0;i<rows;i++){
      const tr = document.createElement('tr');
      for (let j=0;j<cols;j++){
        const td = document.createElement('td');
        td.innerHTML = "&nbsp;";
        tr.appendChild(td);
      }
      table.appendChild(tr);
    }
    this.editor.appendChild(table);
    this.saveContent();
  }

  insertLink() {
    const url = prompt("Enter URL:");
    if (url) {
      const selection = document.getSelection();
      if (!selection.isCollapsed) {
        const link = document.createElement('a');
        link.href = url;
        link.target = "_blank";
        link.textContent = selection.toString();
        selection.getRangeAt(0).deleteContents();
        selection.getRangeAt(0).insertNode(link);
      } else {
        this.apply('createLink', url);
      }
    }
  }

  clearFormat() {
    this.apply('removeFormat');
    this.apply('unlink');
  }

  resetContent() {
    this.editor.innerHTML = "";
    this.saveContent();
    this.updateWordCount();
  }

  copyText() {
    navigator.clipboard.writeText(this.editor.innerText);
    alert("Plain text copied!");
  }

  copyHTML() {
    navigator.clipboard.writeText(this.editor.innerHTML);
    alert("HTML copied!");
  }

  preview() {
    const win = window.open("", "_blank");
    win.document.write(`<html><head><title>Preview</title></head><body>${this.editor.innerHTML}</body></html>`);
    win.document.close();
  }

  exportWord() {
    const title = prompt("Enter document title:", "Assignment") || "Assignment";
    const author = prompt("Enter author:", "Anonymous") || "Anonymous";
    const html = `<html><head><meta charset="utf-8"><title>${title}</title>
      <meta name="author" content="${author}"></head><body>${this.editor.innerHTML}</body></html>`;
    const blob = new Blob(['\ufeff', html], { type: 'application/msword' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${title}-${author}.doc`;
    link.click();
  }

  exportPdf() {
    const title = prompt("Enter PDF title:", "Assignment") || "Assignment";
    const author = prompt("Enter author:", "Anonymous") || "Anonymous";
    const opt = {
      margin: 10,
      filename: `${title}.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };
    html2pdf().from(this.editor).set(opt).toPdf().get('pdf').then(pdf => {
      pdf.setProperties({ title, author });
    }).save();
  }

  saveContent() {
    localStorage.setItem("editorContent", this.editor.innerHTML);
  }

  loadContent() {
    const saved = localStorage.getItem("editorContent");
    if (saved) this.editor.innerHTML = saved;
  }

  autoSave() {
    setInterval(()=>this.saveContent(), 3000);
  }

  updateWordCount() {
    const text = this.editor.innerText.trim();
    const words = text.length>0 ? text.split(/\s+/).length : 0;
    const chars = text.length;
    this.wordCountDisplay.textContent = `Words: ${words} | Characters: ${chars}`;
  }

  addEventListeners() {
    document.getElementById('bold').onclick = ()=>this.apply('bold');
    document.getElementById('italic').onclick = ()=>this.apply('italic');
    document.getElementById('underline').onclick = ()=>this.apply('underline');
    document.getElementById('heading').onchange = e=>this.apply('formatBlock', e.target.value);
    document.getElementById('fontSize').onchange = e=>this.apply('fontSize', e.target.value);
    document.getElementById('fontFamily').onchange = e=>this.apply('fontName', e.target.value);

    document.getElementById('alignLeft').onclick = ()=>this.apply('justifyLeft');
    document.getElementById('alignCenter').onclick = ()=>this.apply('justifyCenter');
    document.getElementById('alignRight').onclick = ()=>this.apply('justifyRight');
    document.getElementById('justify').onclick = ()=>this.apply('justifyFull');

    document.getElementById('colorPicker').onclick = ()=>{
      const c = prompt("Enter color (e.g., red, #ff0000):");
      if(c) this.apply('foreColor', c);
    };
    document.getElementById('highlight').onclick = ()=>this.apply('backColor', 'yellow');

    document.getElementById('orderedList').onclick = ()=>this.apply('insertOrderedList');
    document.getElementById('unorderedList').onclick = ()=>this.apply('insertUnorderedList');
    document.getElementById('indent').onclick = ()=>this.apply('indent');
    document.getElementById('outdent').onclick = ()=>this.apply('outdent');

    document.getElementById('insertImageFromDevice').onclick = ()=>this.insertImageFromDevice();
    document.getElementById('insertImageFromUrl').onclick = ()=>this.insertImageFromUrl();
    document.getElementById('insertTable').onclick = ()=>this.insertTable();
    document.getElementById('insertLink').onclick = ()=>this.insertLink();

    document.getElementById('clearFormat').onclick = ()=>this.clearFormat();
    document.getElementById('resetContent').onclick = ()=>this.resetContent();
    document.getElementById('copyText').onclick = ()=>this.copyText();
    document.getElementById('copyHTML').onclick = ()=>this.copyHTML();
    this.previewButton.onclick = ()=>this.preview();

    document.getElementById('exportWord').onclick = ()=>this.exportWord();
    document.getElementById('exportPdf').onclick = ()=>this.exportPdf();

    
    document.getElementById('undo').onclick = ()=>this.apply('undo');
    document.getElementById('redo').onclick = ()=>this.apply('redo');

  
    this.editor.addEventListener('input', ()=>this.updateWordCount());
  }
}

new Editor();


