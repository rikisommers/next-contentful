/**
 * No modal on any other lab URL (the grid, a case study loaded directly). Next 16.4's strict route
 * matching needs every URL the page slot renders covered in this slot too; `default.tsx` only
 * covers /lab itself.
 */
export default function NoModalHere() {
  return null;
}
