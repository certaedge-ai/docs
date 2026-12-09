---
title: "图片生成 API（Images Generations）"
description: "通过 OpenAI 兼容的 /v1/images/generations 端点调用 gpt-image-1.5、gpt-image-2 生成并保存图片，并核对账单。"
reviewStatus: adapted
updatedAt: "2026-12-10"
---

# 图片生成 API（Images Generations）

使用 OpenAI 兼容的 `POST /v1/images/generations` 端点，可以直接调用 CertaEdge 上已开放的图片模型生成图片并保存到本地。

## 先确认可用模型

调用前，请先在[图片模型公开目录](https://certaedge.com/api/model-catalog/category/image)确认目标模型的 **Availability** 为可用状态，且支持 `POST /v1/images/generations`。

| 推荐可用模型 | 公开资料页与实时费率 | 端点 |
| --- | --- | --- |
| `gpt-image-1.5` | [查看 gpt-image-1.5 资料与费率](https://certaedge.com/api/model-catalog/model/gpt-image-1.5) | `POST /v1/images/generations` |
| `gpt-image-2` | [查看 gpt-image-2 资料与费率](https://certaedge.com/api/model-catalog/model/gpt-image-2) | `POST /v1/images/generations` |

请勿使用标注为 `Catalog only`（仅供参考）的模型 ID，也不要在模型名中自行增删版本号。更多模型对比见[模型选型与协议速查](/getting-started/model-selection)。

## 使用 curl 发送最小请求

先在终端设置你的<PlatformLink to="keys">API Key</PlatformLink>：

```bash
export CERTAEDGE_API_KEY='sk-YOUR_API_KEY'
```

发送图片生成请求并将返回结果保存为 JSON（以 `gpt-image-1.5` 为例）：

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

如果响应包含 `data[0].b64_json`，可用下面的单行命令解码并保存为 `output.png`：

```bash
python3 -c 'import base64, json; d = json.load(open("image-response.json"))["data"][0]; open("output.png", "wb").write(base64.b64decode(d["b64_json"]))'
```

若模型返回的是临时下载链接 `data[0].url`，请及时下载到本地保存，不要依赖临时 URL 长期访问。

## 使用 Python OpenAI SDK

使用官方 `openai` Python SDK 时，将 `base_url` 设为 `https://certaedge.com/v1`：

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

## 计费说明与账单核对

图片模型可能按**文本输入 Token + 图片输出 Token** 的组合规则或按次计费，具体价格取决于所选模型、分辨率、质量参数以及当前账号所属分组倍率。公开页中的示例报价仅对应标注的示例 Token 数，不等同于固定单张一口价。

生成成功后，打开控制台<PlatformLink to="logs">使用日志</PlatformLink>，按请求时间和模型 ID（如 `gpt-image-1.5`）核对实际消耗的输入/输出 Token 与本次扣费。

## 常见问题

| 现象 | 排查方向 |
| --- | --- |
| 返回 `401` | 检查 `CERTAEDGE_API_KEY` 是否完整、未过期且有可用余额。 |
| 返回 `404` 或 HTML | 检查路径是否误拼成 `/v1/v1/images/generations`，并确认模型 ID 与公开目录一致。 |
| 提示模型不可用或无渠道 | 确认该模型不是 `Catalog only`，且你的 API Key 分组允许调用该模型。 |

更多错误排查步骤见[常见问题与错误排查](/getting-started/troubleshooting)。
