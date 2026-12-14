import type { QRFolder } from "@/domain/qr-library";

export function folderOptions(folders: QRFolder[]) {
  const byId = new Map(folders.map(folder => [folder.id, folder]));
  return folders.map(folder => {
    const names = [folder.name], seen = new Set([folder.id]);
    let parent = folder.parentId;
    while (parent && byId.has(parent) && !seen.has(parent)) {
      seen.add(parent);
      const next = byId.get(parent)!;
      names.unshift(next.name); parent = next.parentId;
    }
    return { ...folder, label: names.join(" / "), depth: names.length };
  }).sort((a, b) => a.label.localeCompare(b.label));
}
