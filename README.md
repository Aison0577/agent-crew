# Agent Crew

See what your Claude Code agents are doing, live, as a crew of 3D characters.

![Live board](docs/live.png)

- **Live** shows every open project, its sessions and the agents they started, with who is working, who needs you and who is done.
- **Click an agent** for its task, current move, tools used and recent moves.
- **Today** and **History** show what the crew has done.

![Agent details](docs/agent.png)

## Private by design

Agent Crew only reads the logs Claude Code already keeps on your computer. It makes no network requests and never changes those logs. It stores one small file of its own: which character belongs to which agent.

## Install

On Windows, download the installer from the [latest release](https://github.com/Aison0577/agent-crew/releases/latest) and open it. It is not code-signed, so Windows may show a warning first.

## Run it from the code

You need [Node.js](https://nodejs.org) 22 or newer and Claude Code.

```
npm install
npm run dev     # your own agents
npm run demo    # made-up agents
npm test
npm run dist    # Windows installer, saved in release/
```

It looks in `~/.claude`, or in `CLAUDE_CONFIG_DIR` if you set it. To use another folder, start it with `--claude-dir=PATH`.

## Good to know

- Token counts leave out cached tokens. For very long sessions, an agent's totals cover the recent part of its log.
- Claude Code's log format is not a public standard, so an update to it may need an update here.

The characters are original. `npm run crew` draws them from code in `scripts/crew`. The font is [Space Grotesk](https://github.com/floriankarsten/space-grotesk), under the SIL Open Font License.
