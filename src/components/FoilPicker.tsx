import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useHolo } from '../hooks/useHolo';
import {
  applyChoice,
  lookVars,
  PATTERN_LABEL,
  PATTERNS,
  strainKey,
  strainLook,
  TONE_LABEL,
  TONE_SWATCH,
  TONES,
  type StrainLook,
} from '../lib/foil';
import type { FoilChoice } from '../lib/types';
import { useData } from '../store/DataContext';
import { HoloLayers } from './Holo';

/** A small live card in a given foil. It drifts on its own so the shine shows. */
export function FoilPreview({
  look,
  name,
  caption,
  testId = 'foil-preview',
}: {
  look: StrainLook;
  name: string;
  caption: string;
  testId?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useHolo(ref, 10, true);
  return (
    <div
      ref={ref}
      className="foil-preview holo tilt"
      data-pattern={look.pattern}
      data-tone={look.tone}
      style={lookVars(look) as CSSProperties}
      role="img"
      aria-label={`${name} in ${PATTERN_LABEL[look.pattern]} foil on ${TONE_LABEL[look.tone]}`}
      data-testid={testId}
    >
      <HoloLayers />
      <span className="px">{caption}</span>
      <span className="display emboss nm">{name}</span>
      <span style={{ flex: 1 }} />
      <span className="px">
        {PATTERN_LABEL[look.pattern]} · {TONE_LABEL[look.tone]}
      </span>
    </div>
  );
}

/**
 * Pick a strain's foil: pattern, metal and colour, with a live card on top.
 * Any pick pins all three, so every bag of the strain looks the same; "Back
 * to automatic" lets each bag get its own again. Changes show at once and
 * are saved a moment after you stop, so dragging the colour doesn't write on
 * every step.
 */
export function StrainFoilPicker({
  name,
  order,
}: {
  name: string;
  /** purchase order of the strain's bag, for its automatic look */
  order: number;
}) {
  const { data, setFoil } = useData();
  const key = strainKey(name);
  const base = strainLook(name, order);
  const [draft, setDraft] = useState<FoilChoice | undefined>(() => data.foil?.byStrain?.[key]);
  const look = applyChoice(base, draft);
  const timer = useRef<number | null>(null);
  const pending = useRef<{ choice: FoilChoice | undefined } | null>(null);

  const save = useRef<(choice: FoilChoice | undefined) => void>(() => {});
  useEffect(() => {
    save.current = (choice) =>
      void setFoil((prev) => {
        const byStrain = { ...prev.byStrain };
        if (choice) byStrain[key] = choice;
        else delete byStrain[key];
        return { ...prev, byStrain };
      });
  });
  // save whatever is still waiting when the picker closes
  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
      if (pending.current) save.current(pending.current.choice);
    },
    [],
  );

  function update(patch: FoilChoice | undefined) {
    const next = patch
      ? { pattern: look.pattern, tone: look.tone, hue: look.hue, ...patch }
      : undefined;
    setDraft(next);
    pending.current = { choice: next };
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      timer.current = null;
      pending.current = null;
      save.current(next);
    }, 250);
  }

  return (
    <div className="foil-picker">
      <FoilPreview look={look} name={name} caption={draft ? `Every ${name} bag` : 'Automatic'} />
      <p className="muted" style={{ fontSize: 13 }}>
        {draft
          ? `Every ${name} bag wears this foil, re-ups included.`
          : `Each bag gets its own foil. Pick anything below to give every ${name} bag this one.`}
      </p>

      <div className="field">
        <span>Pattern</span>
        <div className="chips" role="group" aria-label="Pattern">
          {PATTERNS.map((p) => (
            <button
              key={p}
              type="button"
              className="pick"
              aria-pressed={Boolean(draft) && look.pattern === p}
              onClick={() => update({ pattern: p })}
              data-testid={`pattern-${p}`}
            >
              {PATTERN_LABEL[p]}
            </button>
          ))}
        </div>
      </div>

      <div className="field">
        <span>Metal</span>
        <div className="chips" role="group" aria-label="Metal">
          {TONES.map((t) => (
            <button
              key={t}
              type="button"
              className="pick"
              aria-pressed={Boolean(draft) && look.tone === t}
              onClick={() => update({ tone: t })}
              data-testid={`tone-${t}`}
            >
              <span className="swatch" style={{ background: TONE_SWATCH[t] }} aria-hidden="true" />
              {TONE_LABEL[t]}
            </button>
          ))}
        </div>
      </div>

      <label className="field">
        <span>Colour</span>
        <input
          type="range"
          className="hue-range rainbow"
          min={0}
          max={359}
          value={look.hue}
          onChange={(e) => update({ hue: Number(e.target.value) })}
          data-testid="foil-hue"
        />
      </label>

      {draft ? (
        <button type="button" className="btn btn-sm btn-ghost" onClick={() => update(undefined)} data-testid="foil-auto">
          Back to automatic
        </button>
      ) : null}
    </div>
  );
}
