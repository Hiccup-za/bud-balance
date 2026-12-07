/** The stacked foil layers. Put inside an element with the `holo` class. */
export function HoloLayers() {
  return (
    <>
      <span className="hl hl-base" aria-hidden="true" />
      <span className="hl hl-spectrum" aria-hidden="true" />
      <span className="hl hl-shine" aria-hidden="true" />
      <span className="hl hl-grating" aria-hidden="true" />
      <span className="hl hl-sparkle" aria-hidden="true" />
      <span className="hl hl-glare" aria-hidden="true" />
    </>
  );
}
