import { readdir, readFile, access } from 'node:fs/promises';
import { resolve, relative, dirname, sep } from 'node:path';
import assert from 'node:assert/strict';
import ts from 'typescript';

async function files(folder) {
  const result = [];
  for (const entry of await readdir(folder, { withFileTypes: true })) {
    const path = resolve(folder, entry.name);
    if (entry.isDirectory()) result.push(...(await files(path)));
    else if (/\.tsx?$/.test(entry.name)) result.push(path);
  }
  return result;
}
const moduleRoot = resolve('apps/server/src/modules');
const modules = (await readdir(moduleRoot, { withFileTypes: true }))
  .filter((e) => e.isDirectory())
  .map((e) => e.name);
const errors = [];
for (const name of modules) {
  for (const part of ['public.ts', 'controller/routes.ts', 'business', 'data/queries.ts']) {
    try {
      await access(resolve(moduleRoot, name, part));
    } catch {
      errors.push(`${name}: thiếu ${part}`);
    }
  }
}
const sources = [
  ...(await files(moduleRoot)),
  ...(await files('apps/web/src')),
  ...(await files('packages/contracts/src')),
];
for (const file of sources) {
  const local = relative(process.cwd(), file).split(sep).join('/');
  const module = relative(moduleRoot, file).split(sep)[0];
  const serverModule = file.startsWith(moduleRoot + sep);
  const controller = serverModule && local.includes('/controller/');
  const data = serverModule && local.includes('/data/');
  const business = serverModule && local.includes('/business/');
  const source = ts.createSourceFile(
    file,
    await readFile(file, 'utf8'),
    ts.ScriptTarget.Latest,
    true,
  );
  function visit(node) {
    if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
      const specifier = node.moduleSpecifier.text;
      const target = specifier.startsWith('.') ? resolve(dirname(file), specifier) : specifier;
      const normalized = target.split(sep).join('/');
      if (serverModule && target.startsWith(moduleRoot + sep)) {
        const parts = relative(moduleRoot, target).split(sep);
        if (parts[0] !== module && !(parts.length === 2 && parts[1] === 'public.ts'))
          errors.push(`${local}: import liên module phải qua public.ts (${specifier})`);
      }
      if (
        controller &&
        (/\/data\//.test(normalized) || /(?:@prisma|\/generated\/prisma|\/db\.ts)/.test(normalized))
      )
        errors.push(`${local}: controller không truy cập tầng data/Prisma`);
      if (data && /\/(business|controller)\//.test(normalized))
        errors.push(`${local}: data không phụ thuộc business/controller`);
      if (business && /\/controller\//.test(normalized))
        errors.push(`${local}: business không phụ thuộc controller`);
      if (
        !serverModule &&
        /(?:@prisma|@vcraft\/server|\/generated\/prisma|apps\/server)/.test(normalized)
      )
        errors.push(`${local}: web/contracts không phụ thuộc backend/Prisma`);
    }
    if (business && ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression)) {
      let receiver = node.expression.expression;
      while (ts.isPropertyAccessExpression(receiver)) receiver = receiver.expression;
      if (ts.isIdentifier(receiver) && ['db', 'tx'].includes(receiver.text))
        errors.push(`${local}: truy vấn DB phải đặt ở data`);
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
}
assert.equal(errors.length, 0, errors.join('\n'));
console.log(
  `${modules.length} module, ${sources.length} file: cấu trúc và chiều phụ thuộc hợp lệ.`,
);
