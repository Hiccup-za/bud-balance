import { useRef, useState } from 'react';
import { authClient } from '../lib/auth-client';
import { exportCsv } from '../lib/csv';
import { exportJson } from '../lib/db';
import { useData } from '../store/DataContext';

export function SettingsPage() {
  const { data, wipeAll, importData } = useData();
  const fileRef = useRef<HTMLInputElement>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function downloadJson() {
    const json = await exportJson();
    downloadFile('bud-balance-backup.json', json, 'application/json');
    setMessage('JSON export downloaded.');
  }

  function downloadCsv() {
    const csv = exportCsv(data);
    downloadFile('bud-balance.csv', csv, 'text/csv');
    setMessage('CSV export downloaded.');
  }

  async function onImportFile(file: File) {
    setImportError(null);
    try {
      const text = await file.text();
      await importData(text);
      setMessage('Backup imported.');
    } catch (e) {
      setImportError(e instanceof Error ? e.message : 'Import failed.');
    }
  }

  async function onSignOut() {
    await authClient.signOut();
    window.location.href = '/login';
  }

  async function onWipe() {
    if (
      !window.confirm(
        'Delete all stashes, sessions and settings on this device? This cannot be undone.',
      )
    ) {
      return;
    }
    if (!window.confirm('Really wipe all data?')) return;
    await wipeAll();
    setMessage('All data wiped.');
  }

  return (
    <div className="page" data-testid="page-settings">
      <header className="page-header">
        <h1>Settings</h1>
      </header>

      <section className="card">
        <h2 className="card-title">Backup</h2>
        <p className="muted">
          Data stays on this device in IndexedDB. Export before clearing browser data or
          switching phones.
        </p>
        <div className="stack">
          <button type="button" className="btn primary" onClick={downloadJson}>
            Export JSON
          </button>
          <button type="button" className="btn secondary" onClick={downloadCsv}>
            Export CSV
          </button>
          <button
            type="button"
            className="btn secondary"
            onClick={() => fileRef.current?.click()}
          >
            Import JSON
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void onImportFile(f);
              e.target.value = '';
            }}
          />
        </div>
        {importError ? <p className="form-error">{importError}</p> : null}
        {message ? <p className="hint">{message}</p> : null}
      </section>

      <section className="card">
        <h2 className="card-title">Account</h2>
        <button type="button" className="btn secondary" onClick={() => void onSignOut()}>
          Sign out
        </button>
      </section>

      <section className="card danger-zone">
        <h2 className="card-title">Danger zone</h2>
        <button type="button" className="btn danger" onClick={onWipe} data-testid="wipe-btn">
          Wipe all data
        </button>
      </section>

      <p className="muted footnote">Times use Africa/Johannesburg. Money in ZAR.</p>
    </div>
  );
}

function downloadFile(name: string, body: string, mime: string) {
  const blob = new Blob([body], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}