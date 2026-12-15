#!/usr/bin/env node
import { parseArgs } from 'node:util';
import { filterRows, parseSs, runSs, toTable } from '../src/index.js';

const HELP = `portwatch — a tidy view of listening sockets on Linux

Usage:
  portwatch [--state LISTEN] [--port 22] [--proto tcp] [--json] [--watch 5]

Options:
  --state <state>   Filter by socket state (LISTEN, UNCONN, ESTAB, ...)
  --port <port>     Filter by local port
  --proto <proto>   Filter by protocol (tcp, udp)
  --json            Output JSON instead of a table
  --watch <secs>    Refresh every N seconds (minimum 1)
  -h, --help        Show this help

Requires: Linux with iproute2 (the \`ss\` command).
`;

const { values, positionals } = parseArgs({
  args: process.argv.slice(2),
  options: {
    state: { type: 'string' },
    port: { type: 'string' },
    proto: { type: 'string' },
    json: { type: 'boolean' },
    watch: { type: 'string' },
    help: { type: 'boolean', short: 'h' }
  },
  allowPositionals: true
});

if (values.help || positionals.length > 0) {
  console.log(HELP);
  process.exit(0);
}

function render() {
  const rows = filterRows(parseSs(runSs()), values);
  return values.json ? JSON.stringify(rows, null, 2) : toTable(rows);
}

try {
  if (values.watch !== undefined) {
    const seconds = Math.max(1, Number(values.watch) || 3);
    const tick = () => {
      console.clear();
      console.log(render());
    };
    tick();
    setInterval(tick, seconds * 1000);
  } else {
    console.log(render());
  }
} catch (error) {
  console.error(`error: ${error.message}`);
  process.exitCode = 1;
}
