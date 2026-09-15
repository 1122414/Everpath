# 项目经验索引

| 机制 | 适用信号 | 验证状态 | 记录 |
| --- | --- | --- | --- |
| AI 服务商路由必须同步选择地址、模型与凭据 | 换服务商后 AI 不可用，或请求仍指向旧地址 | 本地真实 SDK + 模拟网络验证一次；真实 DeepSeek 待密钥 | [AI Provider 路由](patterns/ai-provider-routing.md) |
