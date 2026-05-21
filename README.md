# OCS 网课助手 - AI 模型题库增强版

基于 [OCS 网课助手](https://docs.ocsjs.com) 的修改版，新增了 **AI 模型自动答题**功能。

## 功能特点

- 支持接入任意 OpenAI 兼容 API 作为题库（OpenAI、DeepSeek、通义千问、智谱GLM、月之暗面、小米MiMo 等）
- 支持 Claude (Anthropic) API
- 支持本地 Ollama 模型
- 自动检测模型列表，下拉选择
- 自动补全 API 路径（`/chat/completions`）
- 推理模型自动提取答案（reasoning_content 兜底）
- 配置简单：只需填写 API 地址和 API Key

## 使用方式

1. 安装油猴脚本管理器（Tampermonkey）
2. 导入本脚本
3. 打开网课页面，点击「题库配置」
4. 选择「AI模型」，填写 API 地址和 Key
5. 点击「测试连接」，选择模型，保存

## 支持的 AI 服务商

| 服务商 | API 地址 |
|--------|---------|
| OpenAI | `https://api.openai.com/v1/chat/completions` |
| DeepSeek | `https://api.deepseek.com/v1/chat/completions` |
| 通义千问 | `https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions` |
| 智谱GLM | `https://open.bigmodel.cn/api/paas/v4/chat/completions` |
| 月之暗面 | `https://api.moonshot.cn/v1/chat/completions` |
| 小米MiMo | `https://token-plan-cn.xiaomimimo.com/v1/chat/completions` |
| Claude | `https://api.anthropic.com/v1/messages` |
| Ollama | `http://localhost:11434/v1/chat/completions` |

## 基于项目

- [OCS 网课助手](https://github.com/ocsjs/ocsjs) - 原项目
