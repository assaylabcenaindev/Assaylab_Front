import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const rules = [
  ['secreto de cliente embebido', /clientSecret\s*:/],
  ['clave privada', /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/],
  ['persistencia de tokens', /(?:localStorage|sessionStorage)\.setItem\([^\n]*(?:token|Token)/],
  ['token público de proveedor', /(?:gh[pousr]_[A-Za-z0-9]{30,}|AKIA[A-Z0-9]{16})/]
];
let errors = 0;
function inspect(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) inspect(path);
    else if (/\.(?:ts|html|json|css)$/.test(path) && !path.endsWith('.spec.ts')) {
      const text = readFileSync(path, 'utf8');
      for (const [label, pattern] of rules) if (pattern.test(text)) {
        console.error(path + ': ' + label);
        errors++;
      }
    }
  }
}
inspect('src');
if (errors) process.exit(1);
console.log('Control preventivo del código fuente aprobado (no sustituye revisión de seguridad).');
