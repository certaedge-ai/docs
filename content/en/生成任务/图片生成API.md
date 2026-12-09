---
title: "Image Generation API (Images Generations)"
description: "Generate and save images with gpt-image-1.5 or gpt-image-2 via CertaEdge's OpenAI-compatible POST /v1/images/generations endpoint and verify billing."
reviewStatus: adapted
updatedAt: "2026-12-10"
---

# Image Generation API (Images Generations) {#图片生成-api-images-generations}

Call CertaEdge's OpenAI-compatible `POST /v1/images/generations` endpoint to generate images with currently available image models and save the output locally.

## Check available models first {#先确认可用模型}

Before sending a request, open the [public image model reference](https://certaedge.com/api/model-catalog/category/image) and confirm the target model is listed as **Available** with `POST /v1/images/generations`.

| Available model | Public reference and live rates | Endpoint |
| --- | --- | --- |
| `gpt-image-1.5` | [gpt-image-1.5 reference & pricing](https://certaedge.com/api/model-catalog/model/gpt-image-1.5) | `POST /v1/images/generations` |
| `gpt-image-2` | [gpt-image-2 reference & pricing](https://certaedge.com/api/model-catalog/model/gpt-image-2) | `POST /v1/images/generations` |

Do not send requests to entries marked `Catalog only`, and keep the exact model ID spelling. For a broader protocol and workload comparison, see [Model Selection and Protocol Quick Reference](/en/getting-started/model-selection).

## Minimal curl request {#使用-curl-发送最小请求}

Set your <PlatformLink to="keys">API Key</PlatformLink> in the current terminal:

```bash
export CERTAEDGE_API_KEY='sk-YOUR_API_KEY'
```

Send an image generation request and save the raw JSON response (using `gpt-image-1.5` as an example):

```bash
curl --request POST 'https://certaedge.com/v1/images/generations' \
  --header "Authorization: Bearer ${CERTAEDGE_API_KEY}" \
  --header 'Content-Type: application/json' \
  --data '{
    "model": "gpt-image-1.5",
    "prompt": "A minimalist architectural lighthouse at sunset, warm studio lighting",
    "size": "1024x1024",
    "n": 1
  }' > image-response.json
```

When the response contains `data[0].b64_json`, decode and save it to `output.png`:

```bash
python3 -c 'import base64, json; d = json.load(open("image-response.json"))["data"][0]; open("output.png", "wb").write(base64.b64decode(d["b64_json"]))'
```

If a model returns a temporary `data[0].url` instead of base64 data, download and persist the file immediately rather than relying on the temporary URL.

## Python OpenAI SDK example {#使用-python-openai-sdk}

With the official `openai` Python SDK, set `base_url` to `https://certaedge.com/v1`:

```python
import base64
import os
from openai import OpenAI

client = OpenAI(
    api_key=os.environ["CERTAEDGE_API_KEY"],
    base_url="https://certaedge.com/v1",
)

result = client.images.generate(
    model="gpt-image-1.5",
    prompt="A clean isometric diagram of an API gateway connecting three model nodes",
    size="1024x1024",
)

item = result.data[0]
if getattr(item, "b64_json", None):
    with open("output.png", "wb") as f:
        f.write(base64.b64decode(item.b64_json))
    print("Saved output.png")
elif getattr(item, "url", None):
    print("Image URL:", item.url)
```

## Billing and usage verification {#计费说明与账单核对}

Image models may be billed by **text input tokens plus image output tokens** or per request, depending on the model, image size, quality settings, and your account group multiplier. Example quotes on the public catalog correspond only to the stated sample token counts and are not a flat per-image price.

After a successful call, open <PlatformLink to="logs">Usage Logs</PlatformLink> and match the timestamp and model ID (such as `gpt-image-1.5`) to verify exact token counts and USD charge.

## Common issues {#常见问题}

| Symptom | What to check |
| --- | --- |
| `401 Unauthorized` | Verify `CERTAEDGE_API_KEY` is complete, active, and has available balance. |
| `404` or HTML response | Check for duplicate `/v1/v1/images/generations` in the URL and verify the exact model ID. |
| Model unavailable | Confirm the model is not marked `Catalog only` and is allowed by your API Key group. |

For the full diagnostic checklist, see [FAQ and Troubleshooting](/en/getting-started/troubleshooting).
