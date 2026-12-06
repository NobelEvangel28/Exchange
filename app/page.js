'use client';

import { useRef, useState } from 'react';

const FORMATS = [
  ['pdf', 'PDF'],
  ['png', 'PNG'],
  ['jpeg', 'JPEG'],
  ['jpg', 'JPG'],
  ['webp', 'WEBP'],
  ['gif', 'GIF'],
  ['word', 'WORD (.docx)'],
  ['pptx', 'PPTX'],
  ['ppt', 'PPT (saved as .pptx)'],
];

const MAX = 69 * 1024 * 1024;

export default function Home() {
  const [files, setFiles] = useState([]);
  const [formats, setFormats] = useState(['png']);
  const [results, setResults] = useState([]);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef(null);

  function addFiles(list) {
    const ok = [];
    const msgs = [];
    for (const f of Array.from(list)) {
      if (!f.type.startsWith('image/')) msgs.push(`"${f.name}" is not an image.`);
      else if (f.size > MAX) msgs.push(`"${f.name}" is over 69 MB.`);
      else ok.push(f);
    }
    setFiles((prev) => [...prev, ...ok]);
    setStatus(msgs.join(' '));
  }

  function toggleFormat(value) {
    setFormats((prev) => (prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value]));
  }

  function removeFile(index) {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  }

  async function convertAll() {
    const jobs = [];
    files.forEach((file) => formats.forEach((format) => jobs.push({ file, format })));

    setBusy(true);
    setResults([]);
    setProgress(0);

    let done = 0;
    for (const job of jobs) {
      setStatus(`Converting ${job.file.name} to ${job.format.toUpperCase()} (${done + 1} of ${jobs.length})...`);

      const fd = new FormData();
      fd.append('file', job.file);
      fd.append('format', job.format);

      let item;
      try {
        const res = await fetch('/api/convert', { method: 'POST', body: fd });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error || 'Conversion failed');
        }
        const blob = await res.blob();
        const disp = res.headers.get('Content-Disposition') || '';
        const match = disp.match(/filename\*=UTF-8''([^;]+)/);
        item = {
          name: match ? decodeURIComponent(match[1]) : `${job.file.name}.${job.format}`,
          url: URL.createObjectURL(blob),
        };
      } catch (err) {
        item = { error: `${job.file.name} → ${job.format.toUpperCase()}: ${err.message}` };
      }

      setResults((prev) => [...prev, item]);
      done++;
      setProgress(Math.round((done / jobs.length) * 100));
    }

    setStatus(`Finished ${done} conversion${done === 1 ? '' : 's'}.`);
    setBusy(false);
  }

  return (
    <>
      <header className="topbar">
        <div className="logo">
          Evangel<span>Convert</span>
        </div>
        <p className="tagline">Convert any image to PDF, PNG, JPEG, JPG, WORD, WEBP, GIF, PPTX or PPT</p>
      </header>

      <main className="container">
        <section className="card">
          <div
            className={`dropzone ${dragging ? 'dragover' : ''}`}
            onClick={() => inputRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={(e) => { e.preventDefault(); setDragging(false); }}
            onDrop={(e) => { e.preventDefault(); setDragging(false); addFiles(e.dataTransfer.files); }}
            role="button"
            tabIndex={0}
          >
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              multiple
              hidden
              onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }}
            />
            <div className="drop-icon">⬆</div>
            <p>
              <strong>Drop images here</strong> or{' '}
              <button className="link-btn" type="button">browse files</button>
            </p>
            <small>You can add many files. Max 69 MB per file.</small>
          </div>

          <h3>Convert to</h3>
          <div className="fmt-grid">
            {FORMATS.map(([value, label]) => (
              <label key={value}>
                <input
                  type="checkbox"
                  checked={formats.includes(value)}
                  onChange={() => toggleFormat(value)}
                />
                {label}
              </label>
            ))}
          </div>

          <div className="file-list">
            {files.map((f, i) => (
              <div className="file-item" key={`${f.name}-${i}`}>
                <span className="name">{f.name}</span>
                <span className="size">{(f.size / 1048576).toFixed(2)} MB</span>
                <button className="remove-btn" type="button" onClick={() => removeFile(i)} aria-label="Remove">
                  ✕
                </button>
              </div>
            ))}
          </div>

          <div className="actions">
            <button
              className="primary-btn"
              type="button"
              onClick={convertAll}
              disabled={busy || files.length === 0 || formats.length === 0}
            >
              {busy ? 'Converting...' : 'Convert'}
            </button>
            <button
              className="ghost-btn"
              type="button"
              disabled={busy}
              onClick={() => { setFiles([]); setResults([]); setStatus(''); }}
            >
              Clear all
            </button>
          </div>

          {busy && (
            <div className="progress">
              <div className="progress-bar" style={{ width: `${progress}%` }} />
            </div>
          )}
          <p className="status" role="status">{status}</p>

          <div className="results">
            {results.map((r, i) =>
              r.error ? (
                <div className="result-item error" key={i}>{r.error}</div>
              ) : (
                <div className="result-item" key={i}>
                  <span>{r.name}</span>
                  <a href={r.url} download={r.name}>Download</a>
                </div>
              )
            )}
          </div>
        </section>
      </main>

      <Chat />
    </>
  );
}

function Chat() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([
    { role: 'assistant', content: 'Hi! I am Evangel AI. Ask me about converting your images, or anything else.' },
  ]);
  const [thinking, setThinking] = useState(false);

  async function send(e) {
    e.preventDefault();
    const text = input.trim();
    if (!text || thinking) return;

    const next = [...messages, { role: 'user', content: text }];
    setMessages(next);
    setInput('');
    setThinking(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: next }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Something went wrong.');
      setMessages((prev) => [...prev, { role: 'assistant', content: data.reply }]);
    } catch (err) {
      setMessages((prev) => [...prev, { role: 'assistant', content: err.message }]);
    } finally {
      setThinking(false);
    }
  }

  return (
    <>
      <button className="chat-toggle" type="button" onClick={() => setOpen(!open)} aria-label="Open Evangel AI chat">
        💬
      </button>

      {open && (
        <section className="chat-panel" aria-label="Evangel AI">
          <header className="chat-header">
            <strong>Evangel AI</strong>
            <button className="icon-btn" type="button" onClick={() => setOpen(false)} aria-label="Close chat">
              ✕
            </button>
          </header>

          <div className="chat-log">
            {messages.map((m, i) => (
              <div key={i} className={`msg ${m.role === 'user' ? 'user' : 'bot'}`}>{m.content}</div>
            ))}
            {thinking && <div className="msg bot typing">Evangel AI is typing...</div>}
          </div>

          <form className="chat-form" onSubmit={send}>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type your message..."
              maxLength={1000}
              autoComplete="off"
            />
            <button className="primary-btn" type="submit" disabled={thinking}>Send</button>
          </form>
        </section>
      )}
    </>
  );
}
