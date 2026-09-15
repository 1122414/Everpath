# AI Provider 路由与凭据隔离

## 信号与机制

切换模型名不等于切换服务商。原 `src/features/ai/index.ts` 除 fake 外只读取 OpenAI 配置，`openai-provider.ts` 使用 SDK 默认地址。只添加 DeepSeek Key 会被判断缺少 Key；同时存在 OpenAI Key 时，即使指定 DeepSeek 仍可能请求 OpenAI。

## 诊断与处理

- 同时检查 Provider、API Key、模型和 baseURL；检查本地配置时只输出是否存在，不输出凭据。
- 显式选择 DeepSeek 后只读取其 Key，不回退到 OpenAI；固定使用官方地址。模型默认 `deepseek-flash`。
- 兼容性应以当前官方协议为准：[DeepSeek Responses API](https://api-docs.deepseek.com/guides/responses_api/) 支持现有 Responses 与结构化输出。无需换 SDK 或把结构化校验改成自由文本解析。
- 保留私人上下文门禁，接通路径草案不代表可以把完整档案外发。
- 测试保留真实 SDK，在 fetch 网络边界替换响应，验证实际 URL、Authorization、模型与 schema。只模拟 SDK 构造器无法证明请求地址正确。

## 支持案例与验证边界

2026-09-15，`src/features/ai/deepseek-provider.test.ts`：实现前观察到 4 项失败（地址错误、凭据错误回退、DeepSeek 不可用、敏感上下文原因误报），默认 OpenAI 回归通过；实现后 5 项通过。

全量 `pnpm test`：75 文件 / 242 项通过；`pnpm lint`、`pnpm typecheck`、`pnpm build`、`bash scripts/check-secrets.sh`、`git diff --check` 通过。

状态：本地验证一次，不是线上联调结果。未提供真实 DeepSeek Key，模型访问权限、额度、真实输出兼容性与 15 秒接口时限仍待验证。未执行数据库 E2E 或 Supabase DB 测试，未更改数据库。浏览器通用“草案生成失败”提示本次未修改，不能仅凭此文案判定服务商故障原因。
