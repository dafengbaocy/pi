# 0.1 一次带回工具调用的会话

开场不读源码。先看一份两轮对话的记录，回答一个问题：模型第二次被叫醒时，它看到了什么？

能用自己的话说清「每次请求都重新发送整段历史」，并指出哪一条是工具的结果，就够了。这同时验收[仓库总览](01-repository.md)里的四个包分工。

## 先猜这三次请求

一次带工具调用的问答，至少要问模型两次。第一次它回答不了，先提出要读文件；程序去读，把内容交回去；第二次它才给出答案。

例子已经建好，不需要装依赖。[conversation.mjs](examples/00-01-offline/conversation.mjs)

```js
const transcript = [{ role: "system", text: "You are Pi." }];

transcript.push({ role: "user", text: "这个仓库有哪些包？" });
send(transcript);
```

`send()` 模拟一次请求：把它拿到的整段 `transcript` 交给模型。先猜三次请求各带几条消息、都是什么角色，再运行：

```sh
node course/examples/00-01-offline/conversation.mjs
```

```text
第 1 次请求，共 2 条消息
  system     You are Pi.
  user       这个仓库有哪些包？

第 2 次请求，共 4 条消息
  system     You are Pi.
  user       这个仓库有哪些包？
  assistant  我先读 README.md
  toolResult packages/agent、packages/ai、packages/tui、packages/coding-agent

第 3 次请求，共 6 条消息
  system     You are Pi.
  user       这个仓库有哪些包？
  assistant  我先读 README.md
  toolResult packages/agent、packages/ai、packages/tui、packages/coding-agent
  assistant  再读 packages/agent/package.json
  toolResult name: @earendil-works/pi-agent-core
```

第 2 次请求里，第一条用户消息还在。模型没有「记得」上一轮，是调用方每次把整段历史重新发过去。

第 3 次请求里，第一个工具结果也还在。每多一次工具调用，历史就多两条：`assistant` 的请求，加 `toolResult` 的结果。

## 五个角色各是什么

- `system`：给模型的固定说明，例如它能用哪些工具。
- `user`：你输入的话。
- `assistant`：模型这一轮说的话。它也可以只提出一个工具调用，不带正文。
- `toolResult`：程序执行工具后，把结果包装成的一条消息。
- 最后再出现一个 `assistant`，是根据工具结果给出的回答。

真实的测试断言的就是这五个角色。文件在 [agent-session-prompt.test.ts](../packages/coding-agent/test/suite/agent-session-prompt.test.ts#L90-L96)：

```ts
expect(harness.session.messages.map((message) => message.role)).toEqual([
	"system",
	"user",
	"assistant",
	"toolResult",
	"assistant",
]);
```

例子和测试的差别只在最后一步：测试里第 2 个 `assistant` 已经生成，例子停在第 3 次请求。前面五个角色完全一致。

## 谁执行了那个工具

`assistant` 说「我先读 README.md」只是一段文字。真正打开文件、读出包名的是 Pi 进程里的工具，角色是 `toolResult`。这条流程里每一步各有归属：

```text
你按下回车
  ↓
Coding Agent 收集历史、注册工具 ──→ 终端界面由 TUI 包绘制
  ↓
Agent Core 发起第 1 次请求 ──→ AI 包调用模型
  ↓                          ↓
  └───── 模型提出：读取 README.md
  ↓
Agent Core 执行 Coding Agent 提供的读取工具
  ↓
工具结果加入历史 → Agent Core 发起第 2 次请求
  ↓
模型给出答案 → Coding Agent 显示
```

决定「执行工具还是再问一次模型」的那段循环叫 **Agent 循环**，在 [agent-loop.ts](../packages/agent/src/agent-loop.ts#L172) 的 `runLoop`。现在只要记住：同一个问题可能触发多次请求，每次都要重发整段历史。

## 真实测试里的同一条断言

[agent-session-prompt.test.ts](../packages/coding-agent/test/suite/agent-session-prompt.test.ts#L63-L99) 里有一个用例做的就是这件事：模型先提出调用 `echo` 工具，工具返回结果，模型再给出回答。

```ts
harness.setResponses([
	fauxAssistantMessage(fauxToolCall("echo", { text: "hello" }), { stopReason: "toolUse" }),
	fauxAssistantMessage("done"),
]);

await harness.session.prompt("start");
```

它用的是假模型供应商（faux），不联网、不花钱，不需要 API key。老师已经跑过这个文件，24 个用例全部通过。

`fauxAssistantMessage` 是给假模型排好的回复，`setResponses` 按顺序喂给循环。第 2 次请求里模型收到的历史，就是第 1 次的 2 条加上这次新增的 `assistant` 和 `toolResult`。

## 留给你的三个问题

1. 如果模型的第一次回答不带工具调用，直接说「我不知道」，会有几次请求？历史里有几条消息？
2. 第二次请求为什么要重发 `system`，而不是只发新增的两条？
3. 假设要再读一个文件。第三次请求的历史会有几条消息，角色顺序是什么？

用自然语言回答即可。第 1 章会用 `console.log` 和调试器检查你是否真的理解「整段历史」这个概念。

### 回答

1. 一次请求，两条消息：`system`、`user`。
2. 服务端不保存对话，所以每次都要重发整段历史。缓存命中是重发的收益，不是原因。详见下面的「读者问答」。
3. 六条消息：`system`、`user`、`assistant`、`toolResult`、`assistant`、`toolResult`。前面的内容一条都不丢，每多一次工具调用就多两条。

## 读者问答

### 第二次请求为什么要重发 `system`，而不是只发新增的两条？

一次模型请求是「一整段消息进，一段回复出」。两次请求之间，服务端不保存对话。如果第二次只发新增的两条，模型看到「我先读 README.md」和一堆包名，却不知道用户问过什么。

重发确实带来缓存收益。[anthropic-messages.ts:1682-1708](../packages/ai/src/api/anthropic-messages.ts#L1682-L1708) 给最后一条 user 或 system 消息加 `cache_control`，让服务端缓存这段历史。[cache-warming.ts](../packages/ai/src/cache-warming.ts) 在缓存快过期时重放上一次请求来续命，预期节省至少 5 美分才发。

因果方向要分清：每次重发整段历史，前缀才完全相同，缓存才可能命中。不是为了命中缓存才重发。

有一个例外印证了这一点。[anthropic-messages.ts:254-260](../packages/ai/src/api/anthropic-messages.ts#L254-L260) 描述了 message threads：服务端自己保存对话时，Pi 比对前后两次请求，前面没变就只发新增部分。「只发新消息」可行，条件是服务端有状态。
