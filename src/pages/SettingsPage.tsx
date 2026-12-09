import { useRef, useState } from 'react';
import { FoilPreview, StrainFoilPicker } from '../components/FoilPicker';
import { exportCsv } from '../lib/csv';
import { exportJson } from '../lib/db';
import { setSoundOn, soundOn } from '../lib/feedback';
import { stashLook, stashOrder, strainKey, strainLook } from '../lib/foil';
import { readHue, saveHue } from '../lib/hue';
import { useData } from '../store/DataContext';

export function SettingsPage() {
  const { data, wipeAll, importData, setFoil } = useData();
  const [scope, setScope] = useState<'all' | 'strain'>('all');
  const [strainId, setStrainId] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [hue, setHue] = useState(() => readHue());
  const [armed, setArmed] = useState(false);
  const [sound, setSound] = useState(() => soundOn());

  // the card the preview shows: the one on the go, else the latest
  const newest = [...data.stashes].sort((a, b) => b.purchasedAt.localeCompare(a.purchasedAt));
  const onTheGo = data.stashes.find((s) => s.id === data.activeStashId && !s.finishedAt) ?? newest[0];
  const current = onTheGo
    ? { name: onTheGo.name, look: stashLook(onTheGo, data.stashes, data.foil) }
    : { name: 'Your strain', look: strainLook('Your strain', 0) };

  // one entry per strain name, its newest bag
  const strains = newest.filter(
    (st, i) => newest.findIndex((x) => strainKey(x.name) === strainKey(st.name)) === i,
  );
  const picked = strains.find((st) => st.id === strainId) ?? strains[0];

  const names = new Map(data.stashes.map((s) => [strainKey(s.name), s.name]));
  const locked = Object.keys(data.foil?.byStrain ?? {}).map((key) => [key, names.get(key) ?? key] as const);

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

      <section className="tile hb" style={{ gap: 12 }} data-testid="foil-settings">
        <span className="px tile-label">Foil</span>
        <div className="seg seg-fill" role="group" aria-label="Which foil">
          <button type="button" className="px" aria-pressed={scope === 'all'} onClick={() => setScope('all')}>
            All cards
          </button>
          <button
            type="button"
            className="px"
            aria-pressed={scope === 'strain'}
            onClick={() => setScope('strain')}
            data-testid="foil-scope-strain"
          >
            One strain
          </button>
        </div>

        {scope === 'all' ? (
          <>
            <FoilPreview look={current.look} name={current.name} caption="Your card" />
            <label className="field">
              <span>Shift every colour</span>
              <input
                type="range"
                className="hue-range rainbow"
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
            <p className="muted" style={{ fontSize: 13 }}>
              Turns the rainbow on every card, this device only. Drag and watch the card above.
            </p>
          </>
        ) : strains.length === 0 ? (
          <p className="muted" style={{ fontSize: 14 }}>
            Add a stash first, then give it its own foil here.
          </p>
        ) : (
          <>
            <label className="field">
              <span>Strain</span>
              <select
                value={picked!.id}
                onChange={(e) => setStrainId(e.target.value)}
                data-testid="foil-strain"
              >
                {strains.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.name}
                  </option>
                ))}
              </select>
            </label>
            <StrainFoilPicker
              key={strainKey(picked!.name)}
              name={picked!.name}
              order={stashOrder(data.stashes, picked!.id)}
            />
          </>
        )}

        {locked.length > 0 ? (
          <div className="stack" style={{ gap: 6 }}>
            <span className="px muted">Strains with their own foil</span>
            <ul className="session-list">
              {locked.map(([key, name]) => (
                <li key={key}>
                  <span>{name}</span>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    style={{ border: 0 }}
                    onClick={() =>
                      void setFoil((prev) => {
                        const byStrain = { ...prev.byStrain };
                        delete byStrain[key];
                        return { ...prev, byStrain };
                      })
                    }
                  >
                    Reset
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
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
