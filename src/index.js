import { execFileSync } from 'node:child_process';

export function splitLocal(value = '') {
  const text = String(value).trim();
  if (text.startsWith('[')) {
    const end = text.indexOf(']:');
    if (end !== -1) return { address: text.slice(1, end), port: text.slice(end + 2) };
  }
  const index = text.lastIndexOf(':');
  if (index === -1) return { address: text, port: '' };
  return { address: text.slice(0, index), port: text.slice(index + 1) };
}

export function parseSs(text = '') {
  const rows = [];

  for (const raw of String(text).split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;

    const parts = line.split(/\s+/);
    if (parts.length < 5) continue;

    const [proto, state, recvq, sendq, local, peer, ...rest] = parts;
    const processField = rest.join(' ');
    const names = [...processField.matchAll(/users:\(\("([^"]+)"/g)].map((match) => match[1]);
    const { address, port } = splitLocal(local);

    rows.push({
      proto,
      state,
      address,
      port,
      peer,
      process: names.join(', ') || '-',
      recvq,
      sendq
    });
  }

  return rows;
}

export function filterRows(rows, filters = {}) {
  const state = filters.state ? String(filters.state).toLowerCase() : null;
  const proto = filters.proto ? String(filters.proto).toLowerCase() : null;
  const port = filters.port ? String(filters.port) : null;

  return rows.filter((row) => {
    if (state && row.state.toLowerCase() !== state) return false;
    if (proto && row.proto.toLowerCase() !== proto) return false;
    if (port && row.port !== port) return false;
    return true;
  });
}

export function toTable(rows) {
  if (!rows.length) return 'No matching sockets.';

  const head = ['PROTO', 'STATE', 'LOCAL', 'PORT', 'PROCESS'];
  const body = rows.map((row) => [row.proto, row.state, row.address, row.port, row.process]);
  const widths = head.map((label, index) =>
    Math.max(label.length, ...body.map((cells) => String(cells[index]).length))
  );
  const render = (cells) =>
    cells.map((cell, index) => String(cell).padEnd(widths[index])).join('  ').trimEnd();

  return [render(head), widths.map((width) => '-'.repeat(width)).join('  '), ...body.map(render)].join('\n');
}

export function runSs() {
  try {
    return execFileSync('ss', ['-H', '-tulpn'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe']
    });
  } catch (error) {
    if (error.code === 'ENOENT') {
      throw new Error('`ss` not found. Install iproute2 and run this on Linux.');
    }
    throw new Error(`Failed to run ss: ${error.message}`);
  }
}
