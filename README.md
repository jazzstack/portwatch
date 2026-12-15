# portwatch

A small Linux CLI that wraps `ss` and gives you a clean, filterable view of listening sockets and the processes behind them. Useful for a quick audit of what's actually exposed on a machine.

Zero runtime dependencies, Node.js 18+, and `iproute2` on Linux.

## Install

```bash
git clone https://github.com/jazzstack/portwatch.git
cd portwatch
npm link
```

## Usage

```bash
portwatch                          # all TCP/UDP sockets
portwatch --state LISTEN           # only listeners
portwatch --port 22                # one port
portwatch --proto tcp --state LISTEN
portwatch --json                   # machine-readable output
portwatch --watch 5                # refresh every 5 seconds
```

Example:

```text
PROTO  STATE   LOCAL       PORT  PROCESS
tcp    LISTEN  0.0.0.0     22    sshd
tcp    LISTEN  [::]        443   nginx
udp    UNCONN  127.0.0.1   53    systemd-resolve
```

Combine it with other tools:

```bash
portwatch --state LISTEN --json | jq '.[] | select(.address == "0.0.0.0")'
```

## Tests

The parser is tested against sample `ss -H -tulpn` output, so the suite runs on any platform:

```bash
npm test
```

## License

MIT © jazzstack
