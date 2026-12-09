interface SpatialMarkerProps {
  label: string;
  onSelect: () => void;
}

export function SpatialMarker({ label, onSelect }: SpatialMarkerProps) {
  return (
    <button
      type="button"
      className="museum-spatial-marker"
      onPointerDown={(event) => event.stopPropagation()}
      onClick={(event) => {
        event.stopPropagation();
        onSelect();
      }}
    >
      <span className="museum-spatial-marker__label">
        <span className="museum-spatial-marker__pin" aria-hidden="true" />
        {label}
      </span>
    </button>
  );
}
