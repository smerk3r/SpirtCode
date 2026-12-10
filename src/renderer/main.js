import { EditorView, keymap, lineNumbers, highlightActiveLine, drawSelection } from "@codemirror/view";
import { EditorState } from "@codemirror/state";
import { defaultKeymap, history, historyKeymap } from "@codemirror/commands";
import { syntaxHighlighting, defaultHighlightStyle } from "@codemirror/language";
import { python } from "@codemirror/lang-python";
import { javascript } from "@codemirror/lang-javascript";
import { html } from "@codemirror/lang-html";
import { css } from "@codemirror/lang-css";
import { oneDark } from "@codemirror/theme-one-dark";
import "./style.css";

let currentPath = null;
let currentLanguage = "python";
let editor;
const languages = { python, javascript, html, css };
const $ = s => document.querySelector(s);
const extensions = lang => [lineNumbers(), highlightActiveLine(), drawSelection(), history(), keymap.of([...defaultKeymap, ...historyKeymap]), syntaxHighlighting(defaultHighlightStyle), oneDark, languages[lang]()];

$("#app").innerHTML = `
<header class="topbar"><div class="brand"><div class="logo">S</div><div><b>SpirtCode</b><small>CODE STUDIO</small></div></div><div class="file-label" id="fileLabel">untitled.py</div><div class="actions"><button id="newBtn">＋ New</button><button id="openBtn">Open</button><button id="saveBtn">Save</button><button class="run" id="runBtn">▶ Run</button></div></header>
<main><aside class="sidebar"><div class="side-title">WORKSPACE</div><button class="side-item active" id="explorerBtn">▤　 Explorer</button><div class="project-card"><span class="dot"></span> My Project<small>LOCAL WORKSPACE</small></div><div class="side-title langs-title">LANGUAGES</div><button class="lang active" data-lang="python"><span>Py</span> Python</button><button class="lang" data-lang="javascript"><span>JS</span> JavaScript</button><button class="lang" data-lang="html"><span>5</span> HTML</button><button class="lang" data-lang="css"><span>#</span> CSS</button><div class="sidebar-bottom">SpirtCode <span>v1.0</span></div></aside>
<section class="workspace"><div class="tabs"><div class="tab active"><span class="tab-dot"></span><span id="tabName">untitled.py</span><span class="tab-close">×</span></div><div class="tab-spacer"></div><span class="saved" id="savedState">● Unsaved</span></div><div class="editor-wrap"><div id="editor"></div></div><footer><span id="status">Ready</span><span id="languageStatus">Python</span><span>UTF-8</span><span>SpirtCode</span></footer></section></main>
<div class="hint">Tip: Ctrl + S to save · Ctrl + Enter to run</div>`;
const host = $("#editor");
function setLanguage(lang) {
  currentLanguage = lang;
  const names = { python:"Python", javascript:"JavaScript", html:"HTML", css:"CSS" };
  const ext = { python:"py", javascript:"js", html:"html", css:"css" };
  document.querySelectorAll(".lang").forEach(b => b.classList.toggle("active", b.dataset.lang === lang));
  $("#languageStatus").textContent = names[lang];
  if (editor) {
    const code = editor.state.doc.toString();
    editor.destroy();
    editor = new EditorView({ state: EditorState.create({ doc: code, extensions: extensions(lang).concat(EditorView.updateListener.of(() => markUnsaved())) }), parent: host });
  }
  if (!currentPath) { $("#fileLabel").textContent = "untitled." + ext[lang]; $("#tabName").textContent = "untitled." + ext[lang]; }
}
function markUnsaved() { $("#savedState").textContent = "● Unsaved"; $("#savedState").classList.add("unsaved"); }
function setSaved(path) { currentPath = path; const name = path.split(/[\\/]/).pop(); $("#fileLabel").textContent = name; $("#tabName").textContent = name; $("#savedState").textContent = "✓ Saved"; $("#savedState").classList.remove("unsaved"); }
function setCode(code) { editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: code } }); }
editor = new EditorView({ state: EditorState.create({ doc: '# Welcome to SpirtCode\\nprint("Hello, world!")\\n', extensions: extensions("python").concat(EditorView.updateListener.of(() => markUnsaved())) }), parent: host });
document.querySelectorAll(".lang").forEach(b => b.addEventListener("click", () => setLanguage(b.dataset.lang)));
$("#newBtn").onclick = async () => { currentPath = null; setCode(""); setLanguage(currentLanguage); $("#status").textContent = "New file"; };
$("#openBtn").onclick = async () => { const file = await window.spirt.openFile(); if (!file) return; currentPath = file.path; const ext = file.path.split(".").pop().toLowerCase(); setLanguage(({py:"python",js:"javascript",html:"html",css:"css"})[ext] || "python"); setCode(file.content); setSaved(file.path); $("#status").textContent = "Opened file"; };
$("#saveBtn").onclick = async () => { const result = await window.spirt.saveFile({ path: currentPath, name: $("#fileLabel").textContent, content: editor.state.doc.toString() }); if (result) { setSaved(result.path); $("#status").textContent = "File saved"; } };
$("#runBtn").onclick = async () => { $("#status").textContent = "Starting…"; const result = await window.spirt.runCode({ language: currentLanguage, code: editor.state.doc.toString() }); $("#status").textContent = result.started ? "Running in separate window" : "Could not start"; };
document.addEventListener("keydown", e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") { e.preventDefault(); $("#saveBtn").click(); } if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); $("#runBtn").click(); } });
