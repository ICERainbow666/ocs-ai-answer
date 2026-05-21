/**
 * OCS 网课助手 - AI 模型题库配置生成器
 *
 * 用法：修改下方 AI_CONFIGS 中的配置，然后将生成的 JSON 填入脚本的题库配置中。
 * 支持：OpenAI / Claude / 本地 Ollama / 任何 OpenAI 兼容 API
 *
 * 两种使用方式：
 * 1. 直接粘贴到油猴脚本的题库配置输入框
 * 2. 作为本地代理服务运行（处理跨域）
 */

// ============================================================
//                     配置区 - 按需修改
// ============================================================

const AI_CONFIGS = {

    // ---------- 方式1: OpenAI (或兼容API) ----------
    openai: {
        enabled: true,
        name: "OpenAI-GPT4",
        url: "https://api.openai.com/v1/chat/completions",     // API 地址
        apiKey: "sk-xxxxxxxxxxxxxxxxxxxxxxxx",                   // 你的 API Key
        model: "gpt-4o",                                         // 模型名称
        baseUrl: "",  // 如果用代理/中转，填这里，否则留空用上面的 url
        // 其他 OpenAI 兼容的 API，只需改 baseUrl 和 model:
        // 智谱清言:  baseUrl: "https://open.bigmodel.cn/api/paas/v4", model: "glm-4"
        // 通义千问:  baseUrl: "https://dashscope.aliyuncs.com/compatible-mode/v1", model: "qwen-turbo"
        // DeepSeek:  baseUrl: "https://api.deepseek.com/v1", model: "deepseek-chat"
        // 月之暗面:  baseUrl: "https://api.moonshot.cn/v1", model: "moonshot-v1-8k"
        // 百川:     baseUrl: "https://api.baichuan-ai.com/v1", model: "Baichuan4"
    },

    // ---------- 方式2: 本地 Ollama ----------
    ollama: {
        enabled: false,
        name: "Ollama-本地",
        url: "http://localhost:11434/v1/chat/completions",
        apiKey: "ollama",                                        // Ollama 不需要真实 key，随便填
        model: "qwen2.5:7b",                                     // 你本地拉取的模型
        // 常用本地模型: qwen2.5:7b, llama3.1:8b, gemma2:9b, glm4:9b
    },

    // ---------- 方式3: Claude (Anthropic) ----------
    claude: {
        enabled: false,
        name: "Claude-Sonnet",
        url: "https://api.anthropic.com/v1/messages",
        apiKey: "sk-ant-xxxxxxxxxxxxxxxxxxxxxxxx",
        model: "claude-sonnet-4-20250514",
    },

    // ---------- 方式4: 自定义本地代理 ----------
    // 如果你运行了本地代理服务（见下方 startLocalProxy），填这里的地址
    localProxy: {
        enabled: false,
        name: "本地代理",
        url: "http://127.0.0.1:3456/answer",
    },
};

// AI 提示词模板（让AI更准确地回答网课题目）
const SYSTEM_PROMPT = `你是一个网课答题助手。请根据题目和选项，直接给出正确答案。
规则：
1. 单选题：只返回一个选项字母（如 A）或选项内容
2. 多选题：返回多个选项字母（如 AB）或选项内容，用#分隔
3. 判断题：返回"正确"或"错误"，或"对"或"错"
4. 填空题：直接返回填空内容
5. 如果不确定，返回你认为最可能的答案
6. 不要解释，只返回答案内容`;

// 答题延迟（秒），避免太快被检测
const ANSWER_DELAY_SECONDS = 3;

// 请求超时（秒）
const TIMEOUT_SECONDS = 60;

// ============================================================
//               生成器 - 一般不需要改下面的内容
// ============================================================

/**
 * 生成 OpenAI 兼容的题库配置
 */
function buildOpenAIWrapper(config) {
    const apiUrl = config.baseUrl
        ? config.baseUrl.replace(/\/+$/, "") + "/chat/completions"
        : config.url;

    return {
        name: config.name,
        homepage: "#",
        method: "post",
        type: "GM_xmlhttpRequest",
        contentType: "json",
        headers: {
            "Content-Type": "application/json",
            "Authorization": "Bearer " + config.apiKey,
        },
        url: apiUrl,
        data: {
            model: config.model,
            messages: [
                { role: "system", content: SYSTEM_PROMPT },
                {
                    role: "user",
                    content: {
                        handler: `return (env) => {
                            let text = "【题目】" + env.title + "\\n";
                            if (env.options) {
                                text += "【选项】\\n" + env.options + "\\n";
                            }
                            if (env.type) {
                                const typeMap = {
                                    single: "单选题",
                                    multiple: "多选题",
                                    judgement: "判断题",
                                    completion: "填空题",
                                };
                                text += "【题型】" + (typeMap[env.type] || env.type) + "\\n";
                            }
                            text += "\\n请直接给出答案，不要解释。如果多选题，用#号分隔多个答案。";
                            return text;
                        }`,
                    },
                },
            ],
            temperature: 0.1,
            max_tokens: 500,
        },
        handler: `return (res) => {
            try {
                const answer = res.choices[0].message.content.trim();
                const question = res.choices[0].message.content; // 题目在 env 里已传入
                return [[question, answer]];
            } catch(e) {
                console.error("解析AI响应失败:", e, res);
                return [];
            }
        }`,
    };
}

/**
 * 生成 Claude 题库配置
 */
function buildClaudeWrapper(config) {
    return {
        name: config.name,
        homepage: "#",
        method: "post",
        type: "GM_xmlhttpRequest",
        contentType: "json",
        headers: {
            "Content-Type": "application/json",
            "x-api-key": config.apiKey,
            "anthropic-version": "2023-06-01",
        },
        url: config.url,
        data: {
            model: config.model,
            max_tokens: 500,
            system: SYSTEM_PROMPT,
            messages: [
                {
                    role: "user",
                    content: {
                        handler: `return (env) => {
                            let text = "【题目】" + env.title + "\\n";
                            if (env.options) {
                                text += "【选项】\\n" + env.options + "\\n";
                            }
                            if (env.type) {
                                const typeMap = {
                                    single: "单选题",
                                    multiple: "多选题",
                                    judgement: "判断题",
                                    completion: "填空题",
                                };
                                text += "【题型】" + (typeMap[env.type] || env.type) + "\\n";
                            }
                            text += "\\n请直接给出答案，不要解释。如果多选题，用#号分隔多个答案。";
                            return text;
                        }`,
                    },
                },
            ],
        },
        handler: `return (res) => {
            try {
                const answer = res.content[0].text.trim();
                return [[answer, answer]];
            } catch(e) {
                console.error("解析Claude响应失败:", e, res);
                return [];
            }
        }`,
    };
}

/**
 * 构建所有启用的题库配置
 */
function buildAllWrappers() {
    const wrappers = [];

    for (const [key, config] of Object.entries(AI_CONFIGS)) {
        if (!config.enabled) continue;

        if (key === "claude") {
            wrappers.push(buildClaudeWrapper(config));
        } else if (key === "localProxy") {
            // 本地代理直接用 GET 请求
            wrappers.push({
                name: config.name,
                homepage: "#",
                method: "get",
                type: "fetch",
                contentType: "json",
                url: config.url,
                data: {},
                handler: `return (res) => {
                    try {
                        if (Array.isArray(res)) return res.map(r => [r.question, r.answer]);
                        return [[res.question, res.answer]];
                    } catch(e) { return []; }
                }`,
            });
        } else {
            // OpenAI 兼容
            wrappers.push(buildOpenAIWrapper(config));
        }
    }

    return wrappers;
}

// ============================================================
//               输出结果
// ============================================================

const result = buildAllWrappers();

// 输出 JSON
const jsonStr = JSON.stringify(result, null, 2);
if (typeof process !== "undefined" && process.stdout) {
    // Node.js 环境
    console.log("=== OCS 题库配置 JSON ===");
    console.log("复制下方JSON，粘贴到脚本的题库配置输入框中：\n");
    process.stdout.write(jsonStr + "\n");
} else {
    // 浏览器控制台
    console.log("=== OCS 题库配置 JSON ===");
    console.log("复制下方JSON，粘贴到脚本的题库配置输入框中：\n");
    console.log(jsonStr);
}

// 导出供其他模块使用
if (typeof module !== "undefined") {
    module.exports = { buildAllWrappers, buildOpenAIWrapper, buildClaudeWrapper, AI_CONFIGS };
}

// ============================================================
//               本地代理服务（可选，解决跨域问题）
// ============================================================
// 如果你遇到跨域问题，可以启动本地代理。
// Node.js 运行: node test1.js --server
// 然后在 AI_CONFIGS.localProxy 中 enabled: true

if (typeof process !== "undefined" && process.argv.includes("--server")) {
    try {
        const http = require("http");
        const https = require("https");
        const url = require("url");

        const PORT = 3456;

        const server = http.createServer((req, res) => {
            // 处理跨域
            res.setHeader("Access-Control-Allow-Origin", "*");
            res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
            res.setHeader("Access-Control-Allow-Headers", "Content-Type");

            if (req.method === "OPTIONS") {
                res.writeHead(200);
                res.end();
                return;
            }

            const parsedUrl = url.parse(req.url, true);

            if (parsedUrl.pathname === "/answer" && req.method === "GET") {
                const question = decodeURIComponent(parsedUrl.query.question || "");
                const options = decodeURIComponent(parsedUrl.query.options || "");
                const type = parsedUrl.query.type || "";

                if (!question) {
                    res.writeHead(400, { "Content-Type": "application/json" });
                    res.end(JSON.stringify({ error: "question 参数不能为空" }));
                    return;
                }

                // 找到第一个启用的非 proxy 配置
                let targetConfig = null;
                for (const [key, config] of Object.entries(AI_CONFIGS)) {
                    if (config.enabled && key !== "localProxy") {
                        targetConfig = { key, config };
                        break;
                    }
                }

                if (!targetConfig) {
                    res.writeHead(500, { "Content-Type": "application/json" });
                    res.end(JSON.stringify({ error: "没有启用的AI配置" }));
                    return;
                }

                callAI(targetConfig.key, targetConfig.config, question, options, type)
                    .then((answer) => {
                        res.writeHead(200, { "Content-Type": "application/json" });
                        res.end(JSON.stringify({ question, answer }));
                    })
                    .catch((err) => {
                        res.writeHead(500, { "Content-Type": "application/json" });
                        res.end(JSON.stringify({ error: err.message }));
                    });
            } else {
                res.writeHead(404, { "Content-Type": "application/json" });
                res.end(JSON.stringify({ error: "Not found. Use GET /answer?question=xxx" }));
            }
        });

        server.listen(PORT, "127.0.0.1", () => {
            console.log(`\n本地代理已启动: http://127.0.0.1:${PORT}/answer`);
            console.log(`使用 GET /answer?question=xxx&options=xxx&type=xxx 调用`);
            console.log(`在 OCS 题库配置中使用 localProxy 地址\n`);
        });

        // 调用 AI API
        function callAI(key, config, question, options, type) {
            return new Promise((resolve, reject) => {
                const typeMap = {
                    single: "单选题",
                    multiple: "多选题",
                    judgement: "判断题",
                    completion: "填空题",
                };

                let userMsg = `【题目】${question}\n`;
                if (options) userMsg += `【选项】\n${options}\n`;
                if (type) userMsg += `【题型】${typeMap[type] || type}\n`;
                userMsg += "\n请直接给出答案，不要解释。如果多选题，用#号分隔多个答案。";

                let requestBody, requestHeaders, requestUrl;

                if (key === "claude") {
                    requestUrl = config.url;
                    requestHeaders = {
                        "Content-Type": "application/json",
                        "x-api-key": config.apiKey,
                        "anthropic-version": "2023-06-01",
                    };
                    requestBody = JSON.stringify({
                        model: config.model,
                        max_tokens: 500,
                        system: SYSTEM_PROMPT,
                        messages: [{ role: "user", content: userMsg }],
                    });
                } else {
                    // OpenAI 兼容
                    const apiUrl = config.baseUrl
                        ? config.baseUrl.replace(/\/+$/, "") + "/chat/completions"
                        : config.url;
                    requestUrl = apiUrl;
                    requestHeaders = {
                        "Content-Type": "application/json",
                        "Authorization": "Bearer " + (config.apiKey || "ollama"),
                    };
                    requestBody = JSON.stringify({
                        model: config.model,
                        messages: [
                            { role: "system", content: SYSTEM_PROMPT },
                            { role: "user", content: userMsg },
                        ],
                        temperature: 0.1,
                        max_tokens: 500,
                    });
                }

                const parsedUrl = new URL(requestUrl);
                const protocol = parsedUrl.protocol === "https:" ? https : http;

                const options2 = {
                    hostname: parsedUrl.hostname,
                    port: parsedUrl.port || (parsedUrl.protocol === "https:" ? 443 : 80),
                    path: parsedUrl.pathname + parsedUrl.search,
                    method: "POST",
                    headers: { ...requestHeaders, "Content-Length": Buffer.byteLength(requestBody) },
                    timeout: (TIMEOUT_SECONDS || 60) * 1000,
                };

                const apiReq = protocol.request(options2, (apiRes) => {
                    let data = "";
                    apiRes.on("data", (chunk) => (data += chunk));
                    apiRes.on("end", () => {
                        try {
                            const json = JSON.parse(data);
                            let answer;
                            if (key === "claude") {
                                answer = json.content?.[0]?.text?.trim() || "";
                            } else {
                                answer = json.choices?.[0]?.message?.content?.trim() || "";
                            }
                            resolve(answer);
                        } catch (e) {
                            reject(new Error("解析AI响应失败: " + e.message + "\n原始响应: " + data));
                        }
                    });
                });

                apiReq.on("error", (e) => reject(new Error("AI请求失败: " + e.message)));
                apiReq.on("timeout", () => {
                    apiReq.destroy();
                    reject(new Error("AI请求超时(" + (TIMEOUT_SECONDS || 60) + "秒)"));
                });

                apiReq.write(requestBody);
                apiReq.end();
            });
        }
    } catch (e) {
        console.error("启动本地代理失败:", e.message);
    }
}

// ============================================================
//                     使用说明
// ============================================================
//
// 【方式一：直接配置 - 推荐，最简单】
//   1. 修改上面 AI_CONFIGS 中的配置（apiKey, model 等）
//   2. 运行此脚本生成 JSON（浏览器控制台或 node test1.js）
//   3. 复制输出的 JSON
//   4. 在油猴脚本 OCS 设置中，找到"题库配置"，粘贴 JSON
//   5. 刷新页面，进入答题
//
// 【方式二：本地代理 - 解决跨域】
//   1. 修改上面 AI_CONFIGS 中的配置
//   2. 运行: node test1.js --server
//   3. 在 AI_CONFIGS 中启用 localProxy
//   4. 将 localProxy 的 JSON 配置粘贴到 OCS 题库配置
//   5. 保持代理服务运行，刷新页面，进入答题
//
// 【支持的AI服务】
//   OpenAI:    url = "https://api.openai.com/v1/chat/completions"
//   DeepSeek:  baseUrl = "https://api.deepseek.com/v1"
//   智谱GLM:   baseUrl = "https://open.bigmodel.cn/api/paas/v4"
//   通义千问:   baseUrl = "https://dashscope.aliyuncs.com/compatible-mode/v1"
//   月之暗面:   baseUrl = "https://api.moonshot.cn/v1"
//   百川:      baseUrl = "https://api.baichuan-ai.com/v1"
//   Ollama:    url = "http://localhost:11434/v1/chat/completions"
//   Claude:    url = "https://api.anthropic.com/v1/messages"
//   其他任何兼容 OpenAI 格式的 API
//
