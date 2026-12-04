# 读懂和修改 Pi

Pi 是一个 agent harness，仓库里有同一问题的两套答案：进程内的一套（Agent Core 加 Coding Agent）和持久化的一套（Durable）。Pi 编码助手只是前一套上面的一个应用。课程目标是读懂 Durable 的源码，并独立给它写一个扩展。

语法学完之前不碰源码。顺序是：语法 → 运行机制 → 语言规则 → TypeScript → harness → 改造。

每一章分**主线**和**引子**。主线是后面会反复用到的写法，讲透。引子在讲义里长这样：

> **引子 · 第 X 章** 一句话说明它是什么，现在只要懂到哪一步。

读到引子不用停，往后走，不懂再翻回去。简单的概念几行讲完，不铺开。

## 章节与顺序

```
① 语法          12 Part   读得出一段 JS 在做什么
② 运行机制       3 Part   源码怎样变成运行中的进程
③ 语言规则      16 Part   语法正确，行为却和 Java、Go 不一样
④ TypeScript     7 Part   类型怎样表达规则，哪些保证只在编译期
⑤ harness       15 Part   Durable 为主线
⑥ 改造           4 Part   独立写一个 Durable 扩展
```

①②用 `.mjs`，不读 Pi 源码。③起每个概念用 Pi 源码里的一两行验证。④⑤的例子来自 Durable 自带的 `packages/durable/test/examples/`。

| 章 | 学完能做到 | 主线 | 引子 |
|---|---|---|---|
| ① 语法 | 拿到一段 JS，说出它在做什么 | 变量与赋值、对象与数组、控制流、函数、模板字符串、解构与展开、模块 | 字符串方法、正则、位运算、`label`、逗号表达式 |
| ② 运行机制 | 说出一段源码从文件到运行中间经过什么 | 先解析再执行、模块只求值一次、Node 怎样找到文件 | 包管理、tsconfig 的其余选项 |
| ③ 语言规则 | 预测一段语法正确的代码的行为 | 值与引用、浅拷贝、闭包、`this`、类与原型、错误、事件循环、Promise、异步迭代、取消 | 生成器细节、Proxy、`WeakMap` |
| ④ TypeScript | 读懂 `harness/types.ts`，分清编译期保证和运行时校验 | 类型标注、泛型、联合与收窄、标签联合、`unknown` 与 `as`、schema | 条件类型、映射类型、`infer` |
| ⑤ harness | 读 Durable 的某个文件时，知道它在整个系统里的位置 | 提交、条目、任务、检查点、恢复、工具、钩子 | 图片处理、遥测、Chord 的远程对象 |
| ⑥ 改造 | 独立写一个 Durable 扩展并通过测试 | 工具、钩子、用测试固定行为 | 热重载 |

## 开场 · 一次带回工具调用的会话（已通过）

不读源码，看一份三次请求的记录，得出一条规则：每次请求都重发整段历史，服务端不保存对话。

**0.1**：先猜三次请求各带几条消息，再运行例子核对。谁执行工具、哪个包负责什么，见[仓库总览](01-repository.md)。[讲义](00-01-offline.md) · [例子](examples/00-01-offline/conversation.mjs)

## 第 1 章 · 语法

交付：读懂开场例子 [conversation.mjs](examples/00-01-offline/conversation.mjs) 的每一行，并能改它。

1. **变量、基础类型与相等判断**（`const`/`let`/`var`、TDZ、`number` 与 `undefined`/`null`、`===` 与真值表）：只讲 JS 和 Java/Go/Python 不同的规则，不重复通用基础。[讲义](01-01-variables.md)
2. **对象与数组**：属性简写与计算属性名、`.` vs `[]`、可选链 `?.`、`Object.hasOwn`、`Array.isArray`、负索引陷阱、`slice` vs `splice`、JSON 对 `undefined` 的处理。[讲义](01-02-objects-arrays.md)
3. **控制流与逻辑运算**（`for...of` vs `for...in`、`switch` 作用域、`&&`/`||`/`??` 与 `??=`）：只讲 JS 特有行为与默认值的假值坑。[讲义](01-03-control-flow.md)
4. **函数**（函数声明与箭头函数、返回对象加括号、默认参数仅触发 `undefined`、剩余参数 `...rest`、函数作为值传递）：只讲 JS 特有规则，回调承接 Part 5。[讲义](01-04-functions.md)
5. **数组方法**（`map`、`filter`、`find`/`findIndex`、`join`、`sort` 字典序与原地修改陷阱、`toSorted`、`reduce`）：只讲 JS 返回值与踩坑规则。[讲义](01-05-array-methods.md)
6. **解构与展开**（对象解构重命名与默认值、`= {}` 参数兜底、数组按位解构、`...` 展开覆盖顺序与浅拷贝边界）。[讲义](01-06-destructuring-spread.md)
7. **模块语法**（具名/默认/命名空间/重导出、`as` 重命名、相对路径 vs 裸导入、CommonJS 识别）：语法收尾，运行机制见第 2 章 Part 2。[讲义](01-07-modules.md) · [例子](examples/02-01-modules/)
8. **读一段没见过的代码**：Durable 例子 `13-chat.ts` 的后 15 行，不带类型部分。综合验收。[讲义](01-08-read-pi-code.md)

第 1 章的实际 Part 数在写讲义时定，上表是起点；已经会的用一道题确认后跳过。

## 第 2 章 · 运行机制

交付：一段多文件的 `.mjs` 程序，能预测它在哪一步失败或打印什么。

1. **先解析再执行**：整份文件的语法检查早于第一行执行，`SyntaxError` 一行都不打印。[讲义](01-01-parse-first.md) · [例子](examples/01-01-parse/)
2. **模块只求值一次**：后导入的文件拿到同一份模块状态，这是第 1 章 Part 7 的原因。[讲义](02-01-modules.md)
3. **Node 怎样找到文件**：`.mjs` 与 `"type"`、相对导入要写扩展名、裸导入去 `node_modules` 和 `"exports"` 找（含 `--conditions=source`）。Node 直接运行 `.ts` 时只删掉类型，不做检查。[讲义](02-03-module-resolution.md)

## 第 3 章 · 语言规则

交付：现场预测三段没见过的脚本的输出。

1. **值与引用**：赋值和传参复制的是引用；`slice` 和展开只复制一层；`===` 比较对象时比的是身份。
2. **`const` 与可变**：`agent.ts:83` 的 `createMutableAgentState` 用闭包让四个字段对外只读。
3. **闭包**：函数记住的是变量本身，不是它当时的值。用闭包给每个会话建一份独立的计数。
4. **`this`**：由调用方式决定；方法拆下来单独调用会丢掉 `this`，箭头函数没有自己的 `this`。
5. **类与原型**：方法在原型上共享，`#x` 是运行时私有，`static`。
6. **错误**：能 `throw` 的是任意值；`finally` 照样执行；`cause`。
7. **事件循环**：一个任务跑到底，`setTimeout` 不会插队。
8. **Promise 与 `await`**：`then` 总是异步；`await` 不阻塞事件循环。
9. **拒绝怎样传播**：漏写 `await`、`forEach(async)`、unhandledRejection。
10. **异步迭代**：`for await`，离开循环时执行 `finally`。
11. **取消**：abort 只置位并派发事件，每一层自己检查。
12. **迭代协议与生成器**（引子，能读即可）。

## 第 4 章 · TypeScript

交付：读懂 `packages/durable/src/harness/types.ts` 里的 `ToolPark` 和 `RunFailure`，并说出哪些保证来自编译期。

1. **类型标注**：参数、返回值、`interface` 与 `type`。tsc 检查，Node 只删类型。
2. **结构化类型**：形状对得上就行，不看名字；`?:` 与 `| undefined`。
3. **联合与收窄**：字面量联合，`switch` 和 `===` 怎样让类型变窄。
4. **标签联合与穷尽检查**：`GenerationCheckpoint`（`generation.ts:72`）。新增一种情况时，让编译器指出要改的地方。
5. **泛型**：`defineTask<Input, Checkpoint, Result, Hooks>`（`generation.ts:184`）的类型参数怎样从用法推出来。
6. **信任边界**：`unknown`、`as`、类型谓词、`asserts`。模型给的参数为什么要运行时校验。
7. **schema 是值**：用 schema 同时得到运行时校验和类型。

## 第 5 章 · harness

交付：拿一份 Durable 会话的记录，把每个条目指到产生它的函数；说清进程死在哪一步会丢什么。

1. **手写 30 行 harness**：问模型、调工具、喂回去、再问。进程在第 3 步死掉，丢什么。
2. **不持久的一套**：跟完 `runLoop`（`agent-loop.ts:172`）的一次请求。同样的死法，它丢什么。
3. **提交**：一次 `commit` 里的写入要么全存要么全不存。例子 `00-conversation`、`01-documents`。
4. **条目**：条目不可变，改历史只能追加。例子 `08-context`。
5. **任务**：每一步存一次检查点。例子 `11-tasks`。
6. **恢复**：关掉再打开，从中断的那一步接着跑。例子 `12-recovery`。
7. **一次问答**：`submit` 到 `wait` 中间发生了什么，读 `generation.ts`。例子 `13-chat`。
8. **观察**：`watch` 看到的是已提交的状态。例子 `04-watches`、`20-late-join`。
9. **工具**：每次调用是一个任务；中途死掉，重跑与否由 `replay` 决定。
10. **等待不占进程**：任务睡在存储里，被信号或时间叫醒。例子 `38-signals`、`40-tool-waits-for-webhook`。
11. **钩子**：工具运行前拦截，等一个人批准。例子 `44-approval-gate`。
12. **运行中途的输入**：steer、follow-up、排队。例子 `19-inbox`。
13. **压缩**：历史太长时先做摘要。例子 `24-compaction`。
14. **子代理**：子会话归一个任务所有，中止会传下去。例子 `21-subagent-foreground`、`23-child-tasks`。
15. **从进程到服务**：一个存储同一时间只能一个进程写，所以多用户要一个服务。p4 的骨架，只读不展开。

## 第 6 章 · 改造

交付：一个测试先红后绿、`npm run check` 无报错的 Durable 扩展，附「问题、例子、方案」说明。

1. **带做一次**：例子 `32-tests-after-edits` 的思路，改写成自己的扩展；用测试固定行为。
2. **独立做一次**：从 `26-plan-mode` 或 `27-reviewer` 出发加一个功能，或者自选题。
3. **复盘**：哪些检查守着这个改动，还可能破坏什么。

第 6 章的 Part 数在写讲义时定。

## 材料

| 文件 | 用途 |
|---|---|
| [PROGRESS.md](PROGRESS.md) | 学到哪了，下次从哪里继续 |
| [00-01-offline.md](00-01-offline.md) | 开场讲义 |
| [01-repository.md](01-repository.md) | 开场的仓库总览 |
| `examples/00-01-offline/` | 开场例子，第 1 章继续用它 |
| [02-01-modules.md](02-01-modules.md) 与 `examples/02-01-modules/` | 第 1 章 Part 7、第 2 章 Part 2 |
| [01-01-parse-first.md](01-01-parse-first.md) 与 `examples/01-01-parse/` | 第 2 章 Part 1 |

新讲义按 `<章>-<节>-<主题>.md` 命名，写在 `course/` 下。旧编号 `00-`、`01-`、`02-` 的三个文件保留原名，重写到对应 Part 时再改。
