# 读懂和修改 Pi

教材采用 Pi v1.8.0。目标是能读常见的 JS、TS 项目，沿一次请求找到 Pi 的实现，并独立修改和验证一个行为。

课程按**章 → 节 → Part**组织。章有一个阶段成果，节有一个可以当场验证的交付，Part 沿同一个任务逐步加条件。每轮只展开当前 Part。已经会的内容用一道短题确认后跳过；验收看能不能把刚学的规则用到新输入或新需求上。[带教约定](../AGENTS.md#pi-课程带教约定) · [学习进度](PROGRESS.md)

**开课前**：老师先装好依赖并构建需要的包，亲自跑通每一课用到的测试。讲义里只写学习者自己就能运行的内容，环境准备的命令不写进讲义。

## 开场 · 离线跑通一次 Pi

不要求读源码。先看一次真实的运行记录，再凭记忆画出四个包的分工，用来验收[仓库总览](01-repository.md)。

- **0.1 一次带回工具调用的会话**：先预测记录里会出现哪些角色，再运行 `agent-session-prompt.test.ts` 核对。核心结论：每轮请求都用整段消息记录重新拼出上下文，不是只发最新一句。[讲义](00-01-offline.md) · [离线例子](examples/00-01-offline/conversation.mjs)

## 第 1 章 · 从源码到运行中的进程

**阶段成果**：拿到一个多文件的 `.mjs`/`.ts` 程序，能预测它在解析、链接、求值、运行的哪一步失败或打印什么；能用调试器停在 Pi 的 `resolveAppMode`（`main.ts:110`）并读出调用栈；能说清 `pi-test.sh` 实际执行的是哪个文件。

### 1.1 引擎：解析、作用域、字节码、调用栈

交付：预测 4 段故障程序的输出；提交一份从字节码到优化、再到去优化的 trace 报告并讲解。

1. **先解析再执行**：整份文件的语法检查早于第一行执行；AST 决定作用域。语法小测兼作 `02-01-run-js.md` 的验收。
2. **作用域在解析时就确定**：块作用域、函数提升、TDZ；`const` 绑定的是名字，值里的对象仍可变。
3. **字节码与 JIT**：Ignition 解释执行，Maglev 与 TurboFan 做投机优化，假设被打破就去优化；用 `--print-bytecode`、`--trace-opt`、`--trace-deopt` 观察。对照 `build-coding-agent-bundle.mjs:247` 的编译缓存。
4. **调用栈与调试器**：`node --inspect-brk`、断点、栈帧；用 `pi-test.sh --help` 停在 `main.ts:110`。

### 1.2 模块图：加载、链接、求值

交付：一个含循环依赖的 4 模块程序，加一个自建的假包；预测求值顺序和 `import.meta.resolve` 的结果。

1. **两个文件，一份计数**：模块只求值一次；导入拿到的是活绑定。现有 [02-01-modules.md](02-01-modules.md) 成为本节正文。
2. **先链接整张图，再按深度优先求值**：带副作用的 import、barrel 导出（`agent/src/index.ts:1-5`）、循环依赖时读到 TDZ。
3. **Node 怎样找到文件**：`.mjs` 与 `"type"`、相对导入要写扩展名、裸导入经 `node_modules` 再按 `exports` 选文件、workspaces 链接、`import.meta.url`（`config.ts:14`）。

### 1.3 Node 直接运行 TypeScript

交付：一个 `.ts` 脚本能用 `node` 直接运行；列出 3 种不可剥离的写法与对应报错；逐步讲解 `pi-test.sh`。

1. **剥离只删类型，不做检查**：`enum` 和参数属性被禁用；相对导入写 `./x.ts`；`import type` 运行时不存在，普通 import 会执行对方模块。
2. **Pi 怎样从源码启动**：Node 不读 tsconfig `paths`，由 `source-resolver.ts:45` 的 `registerHooks` 补上；对比两次 `import.meta.resolve` 的结果。

## 第 2 章 · JavaScript：值、对象与函数

**阶段成果**：能逐行说出 Pi 一段同步代码里每个名字指向哪个对象、哪一步改了共享状态。例子是 `agent.ts:83-112` 的状态访问器和 `:469-474` 的快照。

### 2.1 值、引用与拷贝

交付：`chat.mjs`。`--limit 0` 是有效值，非法数字要报错；取过的快照不会被之后追加的消息改动。学习者要说明每处拷贝为什么放在那一层。

1. **外部输入都是字符串**：类型转换、float64、`NaN`、真值、`||` 与 `??`、`?.()`。锚点 `agent-loop.ts:410`、`read.ts:122-127`。
2. **共享与浅拷贝**：spread 和 `slice` 只复制一层；`Object.assign` 原地修改（`agent-loop.ts:419`）；`structuredClone`；条件展开不写入的键；JSON 往返丢掉什么。
3. **赋值可能执行代码，比较按身份**：对象字面量里的 setter（`agent.ts:104-106`）；`===`、Map、Set、WeakSet 按身份比较；`map`/`filter` 返回新数组，`push`/`sort` 原地修改。

### 2.2 函数、闭包与 `this`

交付：`bus.mjs` 事件总线加按会话独立的取号工厂；预测三种调用写法下的 `this`；派发途中退订不漏、不重复调用监听器。

1. **闭包捕获的是变量本身**：`skipInitialSteeringPoll`（`agent.ts:477,506-512`）；循环头里的 `let` 每轮是新绑定。
2. **`this` 由调用方式决定**：箭头类字段（`agent-session.ts:572,1190`）与调用处内联箭头（`:740`）；方法拆下来单独调用会丢 `this`。
3. **订阅、退订与派发中修改**：退订函数是闭包；遍历 Set 时删除是安全的（`agent.ts:275-278`），遍历数组时 `splice` 会跳过下一个元素（`agent-session.ts:1127,1479-1486`）。

### 2.3 类、原型与错误

交付：`SessionStore` 类，带 `#private`、getter、`static` 工厂，以及带 `code`、`cause` 的 `StoreError`。

1. **class 是原型上的语法糖**：方法在原型上共享，箭头字段每个实例一份；只有 `#x` 是运行时私有（`event-stream.ts:98`），TS 的 `private` 编译后就没了。
2. **能 throw 的是任意值**：`instanceof Error ? … : String(e)`（`agent-loop.ts:775`）；`try` 里 `return` 之后 `finally` 照样执行；Error 子类加 `cause`。

## 第 3 章 · 异步：事件循环、Promise、流与进程

**阶段成果**：拿到一段混用同步代码、Promise、定时器和 I/O 的程序（ESM 和 CJS 都算），能预测输出顺序；能解释 `EventStream`、工具并发、取消机制和 faux 的投递时机。

### 3.1 事件循环与 Promise

交付：现场预测 3 段没见过的脚本，至少一段 `.mjs`、一段 `.cjs`；一个异步保存模块，用固定输入验证顺序和失败由哪一层报告。

1. **一个任务跑到底**：用 `block.mjs` 看阻塞；事件循环的各个阶段；worker 的用途（`image-resize.ts:79-85`）。
2. **微任务与 `nextTick`**：`then` 总是异步；**ESM 顶层模块体本身在微任务里求值，所以 Promise 回调先于 `nextTick`，CJS 里相反**；`setTimeout(0)` 与 `setImmediate` 只在 I/O 回调里有确定顺序。配一对 `.mjs`/`.cjs` 对照，锚点 `faux.ts:350`、`tui.ts:1166`。
3. **`await` 是续体**：不阻塞事件循环；重入保护（`agent.ts:383`、`agent-session.ts:2224-2247`）；`Promise.all` 按输入顺序返回结果（`agent-loop.ts:646-648`）。
4. **拒绝怎样传播**：漏写 `await`、`forEach(async)`、`void p`（`agent-loop.ts:56-67`）、unhandledRejection、`allSettled` 与 `race`。

### 3.2 迭代、流与取消

交付：约 60 行的 `MiniStream`，通过老师准备的 `node:test`，覆盖快慢两种生产节奏、`break`、`result()` 和 abort。

1. **迭代协议与生成器**：`Symbol.iterator`、惰性求值、`yield*`、提前离开循环会调用 `return()`。
2. **异步生成器与 `for await`**：消费方离开循环时执行生成器的 `finally`（`read.ts:81-92`）。
3. **把推送变成拉取**：两个队列加存起来的 resolve（`event-stream.ts:26-84`）。
4. **取消是协作的**：abort 只置位并派发事件，每层自己检查或订阅后退订（`agent.ts:350-352`、`agent-loop.ts:718`、`write.ts:71-73`）。

### 3.3 Node 进程、字节与第一次 Pi 追踪

交付：`run.mjs` 迷你 bash 工具，加一份 faux 事件序列的预测与核对。

1. **子进程与 EventEmitter**：`on`/`off`；输出按任意块到达；超时 kill；`drain`（`bash.ts:133-178`、`main.ts:1072`）。
2. **字节、码元与字素**：`TextDecoder({stream:true})`、`Buffer.byteLength`、`Intl.Segmenter`；字符串 `.length` 不是字数。
3. **Pi 小追踪**：在测试里跑 `agent-loop.test.ts` 的单轮用例，对上 `runLoop` 里 `for await` 的消费（`agent-loop.ts:424-465`）。

## 第 4 章 · TypeScript

**阶段成果**：能读懂 Pi 任意一个 `types.ts`，并逐项指出哪些保证来自编译期检查、哪些数据必须在运行时校验。

### 4.1 检查与结构

交付：给第 2 章的 `chat.mjs` 写类型，`tsc --noEmit` 零错误；另给 5 行代码，逐行判断会「tsc 报错」「正常运行」还是「运行时崩溃」。

1. **tsc 检查，Node 剥离**：`strict` 各子项（`useUnknownInCatchVariables`、属性必须初始化，以及 `event-stream.ts:31` 的 `!`）；`erasableSyntaxOnly`。
2. **结构化类型与对象类型**：`?:` 与 `| undefined` 的区别、多余属性检查、`satisfies Model<any>`（`agent.ts:69`）。

### 4.2 联合与收窄

交付：带穷尽检查的事件 reducer；一个按原因拒绝坏行的 JSONL 加载器。

1. **字面量联合与控制流收窄**（`types.ts:349`）。
2. **标签联合与 `never` 穷尽检查**：`messages.ts:200` 有守卫，`handleEvent` 没有。判断题：为什么新增一种会话事件不会报错，要让它报错该在哪里加守卫。
3. **信任边界**：`unknown`、`as`、类型谓词、`asserts`（`session-manager.ts:362` 对比 `model-config.ts:183`）。

### 4.3 泛型、派生类型与 schema

交付：带类型的工具注册表 `tools.ts`，输入类型从 schema 推出来，模型给的非法参数变成错误结果。

1. **函数类型、泛型与重载**：运行时需要的信息必须以值的形式传入（`event-stream.ts:26`、`types.ts:478`）；Java/C++ 的泛型会在运行时消失，这里也一样。
2. **从值推导类型**：`as const`、`satisfies`、`keyof typeof`、索引访问、工具类型（`keybindings.ts:172-175`、`types.ts:58,180`）。
3. **schema 就是值**：TypeBox 与 `Static`；校验先强制转换再检查（`read.ts:14,25`、`validation.ts:54-66`）。
4. **声明合并与读类型程序**：`declare module`（`messages.ts:72`）、`.d.ts`；条件类型和映射类型只要求能读。

## 第 5 章 · 工具链：构建、解析、测试

**阶段成果**：改了 `packages/ai/src` 的一行后，能说出类型检查、测试、源码运行和安装后的 `pi` 各读的是哪个文件，并用 check 和测试验证。

### 5.1 编译、解析与打包

交付：老师给一个两包的迷你 monorepo，学习者让它从源码运行、通过检查、构建、打包，并为四种进程指出各自读的文件。

1. **tsc 的产物**：`.js`、`.d.ts`、`.map`；`rewriteRelativeImportExtensions`、`verbatimModuleSyntax` 各解决什么问题。
2. **四条解析路径与动态 `import()`**：tsconfig `paths`、vitest 别名、源码运行钩子、安装后的 `exports`（`lazy-oauth.ts:13`）。
3. **构建的拓扑序与启动链**：`bin` → 启动壳 → chunk；`define` 配合 `declare const`（`config.ts:28`）。

### 5.2 测试与守门

交付：一张「改动 → 哪个检查或测试会红」的表，5 行，其中 2 行实际验证（在临时改动上做，验证后撤回）。

1. **测试运行器与可复现性**：vitest、`node:test`、`test.sh`、faux 为什么异步投递；在 vitest 测试里打断点。
2. **`npm run check` 每一步守什么**：entry-graphs 的预算、相对导入写法、运行时依赖必须声明、浏览器冒烟。

## 第 6 章 · 沿一次请求读 Pi

**阶段成果**：拿到一份 faux 会话的事件流，能把每个事件指到产生它的函数和行号，并完成一处工具改动且通过测试。

### 6.1 入口到 Agent

1. **入口与组装**：`main.ts:110,1042`、`sdk.ts:403-455`。
2. **从 prompt 到 Agent，持久化是订阅者之一**：`agent-session.ts:2200,1980,1238`。

### 6.2 循环与流

1. **无工具的一轮**：请求、流式事件、消息落地。
2. **一次工具调用**：找不到工具、参数非法、被拦截，都变成 `isError` 结果（`agent-loop.ts:708-779`）。
3. **多轮、截断与停止**：`:254-327`。

### 6.3 工具、会话与观察窗口

1. **真实的 read 工具**：当课改一个上限，让测试通过。
2. **JSONL 会话树**：`session-manager.ts:362,390,579,1243,1618`。
3. **print/json 观察窗口**：没有 TUI 时怎样看到事件流。
4. **选读，至少 1 项**：compaction、扩展、settings 与鉴权、TUI 差分渲染。

## 第 7 章 · 独立修改 Pi

**阶段成果**：交付一个测试先红后绿、check 无报错、附「问题、例子、方案」说明的改动。

### 7.1 由老师带做一次

1. **用测试固定现状**：用 harness 和 faux 写测试。
2. **实现、回归与说明**：写入空内容时，在 `write.ts:85` 的成功提示里说明内容为空；跑相邻测试与 check。

### 7.2 独立做一次

1. **从候选题里选一个**：给 `CustomAgentMessages` 加一种消息，让编译器指出要改的地方；或改 read 工具对非整数 `limit` 的处理并补测试；或给 print 模式加一条可验证的输出。
2. **复盘**：哪些检查守着这个改动，还可能破坏什么。

## 第 8 章 · 结课项目：自建最小 harness（可选）

按分支名和最初的目标建议做。每步都和 Pi 的对应文件对照。

1. **模型端**：本地假 SSE 服务加异步生成器，复用 `MiniStream`。
2. **工具注册表**：复用第 4 章的 `tools.ts`。
3. **循环与停止规则**。
4. **JSONL 会话树**。
5. **需求中途变更，加一次故障演练。**

## 规模与取舍

核心 54 个 Part，另有选读 1–3 个、结课项目 5 个。按每周 3 节算，核心约 4.5 个月。需要压缩时，优先删结课项目、把 1.1.3 只保留实验、把 3.3.2 并进 6.3.1。

## 现有材料去向

| 现有文件 | 新位置 |
| --- | --- |
| [01-repository.md](01-repository.md) | 0.1 的验收材料；Schema 一段并入 4.3.3 |
| [02-01-run-js.md](02-01-run-js.md) | 1.1.1 开头的小测证据；编译问答作为引子 |
| [02-01-modules.md](02-01-modules.md) 与 `examples/02-01-modules/` | 1.2.1 的正文与例子 |

新讲义按 `<章>-<节>-<Part>-<主题>.md` 命名，写在 `course/` 下。上面三个文件在对应的 Part 重写时改名并移入新编号。
