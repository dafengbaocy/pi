# 第一节 · 从终端看 Pi 的仓库结构

本节目标是看到一个问题时，知道先查哪个包。读这张分工图不需要 JS 或 TS 基础。

```text
Coding Agent   用户启动的终端应用，提供读写文件等工具
  ├─ TUI         显示输入框、消息和工具执行情况
  └─ Agent Core  管理对话循环，调工具，把结果加入下一轮
       └─ AI      通过统一接口向模型厂商发请求并接收回复
```

以“这个仓库有哪些包”为例。模型可以请求读取仓库说明。Agent Core 调用 Coding Agent 提供的读取工具，把结果加入上下文，再通过 AI 包问模型。模型这时可以依据文件内容回答。

图中最值得看的是 Agent Core 和 AI 的分工：查工具结果如何进入下一轮，读 Agent Core；查怎样向某个厂商发请求，读 AI。另一个包 Durable 提供可恢复的运行时，能在进程重启后从保存的进度继续。

[仓库包总览](../README.md) · [官方工作原理](../packages/coding-agent/docs/how-pi-works.md) · [Durable 说明](../packages/durable/README.md)
