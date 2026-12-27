# dsh-opencode-cost

A DeepSeek Harness sidebar plugin that shows your OpenCode Go subscription quota usage.

[中文](README.md)

![OpenCode Go Balance](icon.svg)

## Features

- `OPENCODE GO` label with two progress bars in the sidebar footer: **5-hour** rolling window and **weekly** usage; the bars fill the available width
- Click to open the full view: **5-hour / weekly / monthly** windows with bars, percentages and reset times
- Refreshes when the panel opens and every 5 minutes; keeps the last data if a refresh fails
- Color threshold: red at ≥ 90%, orange at ≥ 70%, green otherwise
- Uses the existing DSH credential `OPENCODE_GO_API_KEY` — **no opencode CLI and no terminal login needed**

## Requirements

- DeepSeek Harness `0.2.1-rc.2` or newer
- An OpenCode Go provider and its `OPENCODE_GO_API_KEY` credential configured in DSH
  (DSH's `opencode-go` model route uses `apiKeyEnv: OPENCODE_GO_API_KEY`)

## Install

### Web UI

In the sidebar choose **Plugins → Add plugin**, enter `dsh-opencode-cost`, and install.

### CLI

```sh
dsh plugin --profile desktop add dsh-opencode-cost
```

Pin a version with `dsh-opencode-cost@1.0.2` if desired.

### Plugin index

1. Enable **Custom plugin indexes** under **Plugins → Experimental plugins**.
2. Open **Plugins → Discover** and add this index source:

   ```text
   https://cdn.jsdelivr.net/npm/dsh-opencode-cost/market/index.json
   ```

3. Search for **OpenCode Go Quota** and install.

### GitHub

```sh
dsh plugin --profile desktop add github:L-evi/dsh-opencode-cost
```

For production use, pin a commit with `#<commit>`.

## Usage

- Sidebar footer: `OPENCODE GO` plus the 5-hour and weekly bars.
- Click to open all three windows, reset times, and a manual refresh button.
- Data comes from `https://opencode.ai/inference/go/v1/usage` using `Authorization: Bearer <OPENCODE_GO_API_KEY>`.
- The plugin only reads and displays quota; it does not change model configuration.

## Configuration

No plugin configuration is required.

The credential reference is fixed to `OPENCODE_GO_API_KEY`. If your OpenCode Go route uses another environment variable name, rename it in DSH model settings or edit the reference in `index.js` and install locally.

## Privacy and security

- Connects only to `https://opencode.ai`; no telemetry is sent.
- The API key is read and used only inside the DSH Host process. It is never returned to the browser or written to logs.
- The browser receives only usage percentages, reset times, and the fetch time.
- The plugin does not read or modify session logs or other plugins' data.

## Development

- Plain ESM, no third-party runtime dependencies, no build step.
- Rebuild the market index:

  ```sh
  node scripts/build-market-index.mjs
  ```

- Validate the package (syntax, manifest, icon, market index):

  ```sh
  node scripts/verify.mjs
  ```

- Install locally:

  ```sh
  dsh plugin --profile desktop add <absolute path to this directory>
  ```

## License

[MIT](LICENSE)

OpenCode Go and its quota API are part of OpenCode. This project is not an official OpenCode product.
