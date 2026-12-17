/**
 * Trainer art, picked up by file name: src/ui/trainers/portraits/flannery.webp is Flannery's portrait and
 * src/ui/trainers/skills/flannery.webp is her skill. Until a file exists, the UI shows text in its place.
 */
const files = import.meta.glob<string>('./trainers/{portraits,skills}/*.{webp,png,jpg}', { eager: true, query: '?url', import: 'default' });

export function trainerArt(kind: 'portraits' | 'skills', name: string): string | undefined {
  const stem = `./trainers/${kind}/${name.toLowerCase()}.`;
  return Object.entries(files).find(([path]) => path.startsWith(stem))?.[1];
}
