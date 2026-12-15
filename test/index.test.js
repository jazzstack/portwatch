import { test } from 'node:test';
import assert from 'node:assert/strict';
import { filterRows, parseSs, splitLocal, toTable } from '../src/index.js';

const FIXTURE = [
  'tcp   LISTEN 0      4096   0.0.0.0:22        0.0.0.0:*     users:(("sshd",pid=421,fd=3))',
  'tcp   LISTEN 0      128    [::]:443          [::]:*        users:(("nginx",pid=88,fd=6))',
  'udp   UNCONN 0      0      127.0.0.1:53      0.0.0.0:*     users:(("systemd-resolve",pid=204,fd=12))',
  'tcp   ESTAB  0      0      10.0.0.5:54322   10.0.0.1:443'
].join('\n');

test('splitLocal handles IPv4, IPv6 and bare values', () => {
  assert.deepEqual(splitLocal('0.0.0.0:22'), { address: '0.0.0.0', port: '22' });
  assert.deepEqual(splitLocal('[::]:443'), { address: '::', port: '443' });
  assert.deepEqual(splitLocal('[::1]:8080'), { address: '::1', port: '8080' });
  assert.deepEqual(splitLocal('0.0.0.0:*'), { address: '0.0.0.0', port: '*' });
});

test('parseSs extracts protocol, state, address, port and process', () => {
  const rows = parseSs(FIXTURE);
  assert.equal(rows.length, 4);
  assert.deepEqual(
    rows.map((row) => row.process),
    ['sshd', 'nginx', 'systemd-resolve', '-']
  );
  assert.equal(rows[0].port, '22');
  assert.equal(rows[1].address, '::');
  assert.equal(rows[2].state, 'UNCONN');
});

test('filterRows combines filters', () => {
  const rows = parseSs(FIXTURE);
  assert.equal(filterRows(rows, { state: 'LISTEN' }).length, 2);
  assert.equal(filterRows(rows, { port: '22', proto: 'tcp' }).length, 1);
  assert.equal(filterRows(rows, { state: 'establish' }).length, 0);
});

test('toTable renders a readable table and empty state', () => {
  const table = toTable(parseSs(FIXTURE).slice(0, 1));
  assert.match(table, /PROTO/);
  assert.match(table, /sshd/);
  assert.equal(toTable([]), 'No matching sockets.');
});
