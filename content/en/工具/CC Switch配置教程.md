---
title: "CC Switch Setup for CertaEdge"
description: "Connect Codex CLI or Claude Code to CertaEdge in CC Switch. Choose the correct Base URL and verify your first request in Usage Logs."
reviewStatus: adapted
updatedAt: "2026-12-01"
---

# CC Switch Setup for CertaEdge {#cc-switch-配置教程}

In CC Switch, use `https://certaedge.com/v1` for **Codex CLI** and `https://certaedge.com` for **Claude Code**. The Base URL depends on the app you select.

Install [CC Switch](https://github.com/farion1231/cc-switch/releases) and [Codex CLI](/en/tools/codex) or [Claude Code](/en/tools/claude-code). Have an active CertaEdge API key ready.

## Option 1: Import from CertaEdge {#方式一-从-certaedge-导入}

1. Sign in, open <PlatformLink to="keys">API Keys</PlatformLink>, and find an existing, active key.
2. Open its row actions menu and select **CC Switch**.
3. Select the target application, such as Claude or Codex. You can use `CertaEdge` as the provider name.
4. Copy the exact ID of an available model into **Primary model**. Check the model against the endpoint and tool-calling requirements below.
5. Click **Open CC Switch** and select the installed CC Switch application in the system prompt.
6. Review the address, key, and model on the import confirmation screen, then save.

The import link contains your API Key. Do not share it or paste it into a public webpage. If the application does not open, confirm CC Switch is installed on this computer and allow the system to open its custom link.

## Option 2: Add a provider manually {#方式二-手动添加}

1. Select the target application in CC Switch. For your first connection, use direct mode so you can test without also changing local routing rules.
2. Click **Add provider**, then select **Custom configuration**.
3. Set the name to `CertaEdge`. Use the endpoint below and the key copied from the <PlatformLink to="keys">console</PlatformLink>.
4. Enter an <PlatformLink to="models">available model ID</PlatformLink> in the application's model settings, then add the provider.

| Target application | Base URL to enter | Endpoint and capability to check |
| --- | --- | --- |
| Claude Code | `https://certaedge.com` | `POST /v1/messages` and tool calling |
| Codex CLI | `https://certaedge.com/v1` | `POST /v1/responses` and tool calling |

To check a model, open the [public model reference](https://certaedge.com/api/model-catalog/). Use an available model with the required endpoint and tool support, then confirm that your API key allows that model. If a suitable model is unavailable, choose another that meets the requirements before testing. See [Base URL and model selection](/en/getting-started/base-url) for other clients and full request URLs.

If the form requires JSON or TOML, follow the fields in the [Claude Code](/en/tools/claude-code) or [Codex](/en/tools/codex) guide. CC Switch manages credential files, so avoid mixing its credential management with manually configured environment variables.

![CertaEdge provider fields in CC Switch](/images/configuration/en/cc-switch.svg)

*This is a field diagram. Forms may differ between versions.*

## Confirm the provider is active {#确认真正启用}

Click **Switch** or **Enable** on the CertaEdge card and confirm it shows **In use**. Saving a card or seeing a **Direct** label alone does not mean the configuration is active.

Exit and restart Codex CLI, or start a fresh Claude Code session.

1. In the new session, ask: “Reply with the word connected. Do not use tools or modify files.”
2. Open CertaEdge <PlatformLink to="logs">Usage Logs</PlatformLink> and match the new entry by time and model ID. A reply and a matching successful request confirm that the session used CertaEdge. The test uses your account's normal model rates.
3. If the app replies but no matching entry appears, check the selected provider, any overrides, and the actual destination in routing or aggregation mode. For `401`, check the key and its enabled status. For `404`, compare the Base URL, endpoint and exact model ID with the [troubleshooting guide](/en/getting-started/troubleshooting).
