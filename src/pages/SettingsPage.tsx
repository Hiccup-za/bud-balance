import { useRef, useState } from 'react';
import { exportCsv } from '../lib/csv';
import { exportJson } from '../lib/db';
import { setSoundOn, soundOn } from '../lib/feedback';
import { readHue, saveHue } from '../lib/hue';
import { useData } from '../store/DataContext';

export function SettingsPage() {
  const { data, wipeAll, importData } = useData();
  const fileRef = useRef<HTMLInputElement>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [hue, setHue] = useState(() => readHue());
  const [armed, setArmed] = useState(false);
  const [sound, setSound] = useState(() => soundOn());

  async function downloadJson() {
    const json = await exportJson();
    downloadFile('bud-balance-backup.json', json, 'application/json');
    setMessage('Backup downloaded.');
  }

  function downloadCsv() {
    downloadFile('bud-balance.csv', exportCsv(data), 'text/csv');
    setMessage('CSV downloaded.');
  }

  async function onImportFile(file: File) {
    setImportError(null);
    try {
      await importData(await file.text());
      setMessage('Backup imported.');
    } catch (e) {
      setImportError(e instanceof Error ? e.message : 'Import failed.');
    }
  }

  async function onWipe() {
    if (!armed) {
      setArmed(true);
      window.setTimeout(() => setArmed(false), 4000);
      return;
    }
    setArmed(false);
    await wipeAll();
    setMessage('Everything wiped.');
  }

  return (
    <div className="stack" data-testid="page-settings" style={{ maxWidth: 720 }}>
      <h1 className="display chrome page-title">You</h1>

      <section className="tile hb" style={{ gap: 12 }}>
        <span className="px tile-label">Foil</span>
        <div className="hue-preview foil" aria-hidden="true" />
        <label className="field">
          <span>Shift the colours</span>
          <input
            type="range"
            className="hue-range"
            min={0}
            max={359}
            value={hue}
            onChange={(e) => {
              const v = Number(e.target.value);
              setHue(v);
              saveHue(v);
            }}
            data-testid="hue-range"
          />
        </label>
      </section>

      <section className="tile hb" style={{ gap: 12 }}>
        <span className="px tile-label">Logging</span>
        <label className="toggle">
          <span>Sounds when you log</span>
          <input
            type="checkbox"
            checked={sound}
            onChange={(e) => {
              setSound(e.target.checked);
              setSoundOn(e.target.checked);
            }}
            data-testid="sound-toggle"
          />
        </label>
      </section>

      <section className="tile hb" style={{ gap: 12 }}>
        <span className="px tile-label">Backup</span>
        <p className="muted" style={{ fontSize: 14 }}>
          Your stashes and sessions live on this device only. Back up before clearing your browser or
          switching phones.
        </p>
        <div className="dock-row" style={{ flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-foil" onClick={downloadJson}>
            Export backup
          </button>
          <button type="button" className="btn" onClick={downloadCsv}>
            Export CSV
          </button>
          <button type="button" className="btn" onClick={() => fileRef.current?.click()}>
            Import backup
          </button>
        </div>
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
        {importError ? <p className="form-error">{importError}</p> : null}
        {message ? (
          <p className="mint" role="status" style={{ fontSize: 14 }}>
            {message}
          </p>
        ) : null}
      </section>

      <section className="tile hb" style={{ gap: 12 }}>
        <span className="px tile-label">Danger zone</span>
        <button type="button" className="btn btn-danger" onClick={onWipe} data-testid="wipe-btn">
          {armed ? 'Tap again — this deletes everything' : 'Wipe all data'}
        </button>
      </section>

      <p className="px muted" style={{ textAlign: 'center', padding: '8px 0 16px' }}>
        Times in Africa/Johannesburg · money in ZAR
      </p>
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
