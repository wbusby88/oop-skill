import { createHash } from 'node:crypto';
import { readdirSync, lstatSync, readFileSync, mkdirSync, copyFileSync, chmodSync, writeFileSync } from 'node:fs';
import { join, resolve, relative, dirname, isAbsolute, sep } from 'node:path';

export const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');
export function files(root, prefix = '') {
  return readdirSync(join(root, prefix)).sort().flatMap((name) => {
    if (name === '.git') return [];
    const path = prefix ? `${prefix}/${name}` : name;
    const stat = lstatSync(join(root, path));
    if (stat.isSymbolicLink() || (!stat.isDirectory() && !stat.isFile())) throw new Error(`unsupported entry: ${path}`);
    return stat.isDirectory() ? files(root, path) : [path];
  });
}
export function manifest(root) {
  return files(root).map((path) => {
    const bytes = readFileSync(join(root, path));
    return { path, bytes: bytes.length, mode: lstatSync(join(root, path)).mode & 0o777, sha256: hash(bytes) };
  });
}
export function copyTree(source, destination) {
  source = resolve(source); destination = resolve(destination);
  const rel = relative(source, destination);
  if (!rel || (rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel))) throw new Error('destination must be outside source');
  mkdirSync(destination, { recursive: true });
  for (const entry of manifest(source)) {
    const target = join(destination, entry.path);
    mkdirSync(dirname(target), { recursive: true });
    copyFileSync(join(source, entry.path), target); chmodSync(target, entry.mode);
  }
}
export function json(path, data) { writeFileSync(path, JSON.stringify(data, null, 2) + '\n'); }
