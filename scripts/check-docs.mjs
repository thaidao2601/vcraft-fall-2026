import { readdir, readFile, access } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import assert from 'node:assert/strict';

async function markdown(folder) {
  const result = [];
  for (const entry of await readdir(folder, { withFileTypes: true })) {
    const path = `${folder}/${entry.name}`;
    if (entry.isDirectory()) result.push(...(await markdown(path)));
    else if (entry.name.endsWith('.md')) result.push(path);
  }
  return result;
}
const files = ['README.md', 'CONTRIBUTING.md', 'GLOSSARY.md', ...(await markdown('docs'))],
  errors = [];
for (const file of files) {
  const text = await readFile(file, 'utf8');
  if ((text.match(/^\s*```/gm)?.length ?? 0) % 2) errors.push(`${file}: khối code chưa đóng`);
  for (const match of text.matchAll(/\[[^\]]*\]\(([^)]+)\)/g)) {
    const path = match[1].split('#')[0].replace(/^<|>$/g, '');
    if (!path || /^(?:https?:|mailto:)/.test(path)) continue;
    try {
      await access(resolve(dirname(file), decodeURIComponent(path)));
    } catch {
      errors.push(`${file}: liên kết không tồn tại ${path}`);
    }
  }
}
const questions = await readFile('docs/decisions/question-choices.md', 'utf8');
const ids = [...questions.matchAll(/^## Q(\d+)\s/gm)].map((m) => Number(m[1]));
assert.deepEqual(
  ids,
  Array.from({ length: 29 }, (_, i) => i + 1),
  'Cần giữ đủ Q1–Q29, đúng thứ tự và không trùng.',
);
assert.equal(errors.length, 0, errors.join('\n'));
console.log(`${files.length} tài liệu: liên kết nội bộ, khối code và Q1–Q29 hợp lệ.`);
