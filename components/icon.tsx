/** A logo from the sprite in public/icons.svg. It takes the text colour. */
export function Icon({ name, className }: { name: string; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <use href={`/icons.svg#${name}`} />
    </svg>
  );
}
