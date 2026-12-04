# 学到哪了

## 下次从这里继续

**先用两题确认第 2 章 Part 3（Node 怎样找到文件），随后进入第 3 章 Part 1（值与引用）**：[讲义](02-03-module-resolution.md) · [课程大纲](README.md#第-3-章--语言规则)。

第 2 章 Part 1、Part 2 已通过；Part 3 讲义与答案已写完，待下次回顾确认「原生 Node ESM 相对导入不可省后缀」和「Node 直接跑 `.ts` 只做类型擦除不做检查」后，即进入第 3 章（语言规则）。

## 2026-12-03

用过[第一章的仓库总览讲义](01-repository.md)。讲过 Coding Agent、TUI、Agent Core、AI 的分工，以及 Durable 的用途。尚未记录学习者独立定位模块的练习。

## 2026-12-04

**第 2 章 Part 3 已讲完，待两题收尾确认**（[讲义](02-03-module-resolution.md)）。

- **讲过的内容**：三类导入路径（`node:`、相对导入写全后缀、裸导入查 `node_modules` 与 `"exports"` / `--conditions=source`）、`.mjs`/`.cjs`/`.js` 的 `"type"` 规则、Node 直接运行 `.ts` 只做类型擦除（不检查类型、不支持 `enum`）。
- **学习者独立完成的证据**：
  - 独立判断裸导入走 `package.json` 映射，以及跨文件静态导入时先解析依赖树再执行、死分支语法错会拦住入口首行打印。
  - 待确认：相对导入省略扩展名会抛 `ERR_MODULE_NOT_FOUND`，以及 `node` 跑 `.ts` 不报传参类型错。

**第 2 章 Part 2 已通过**（[讲义](02-01-modules.md)）。

- **讲过的内容**：模块只求值一次（顶层状态进程内共享）、ES 模块活绑定（导出模块改值导入方立即可见，导入绑定本身只读不能重赋值）、模块级全局变量在多会话场景下的串号问题与 `keys.ts` 对照。
- **学习者独立完成的证据**：
  - 独立预测 `api.mjs` 输出为 `1 2 3`、导出变量 `inc()` 后导入方读到 `1`、以及按会话创建计数隔离多会话；课堂补充确认了 ESM 导入绑定只读（在导入方写 `id = 99` 会抛 `TypeError: Assignment to constant variable.`）。

**第 2 章 Part 1 已通过**（[讲义](01-01-parse-first.md)）。

- **讲过的内容**：V8 先解析整份文件及静态 `import` 依赖树再逐行执行、`SyntaxError`（含死分支与早期重复声明错误）零输出拦截、运行期 `ReferenceError`/`TypeError`、动态 `import()` 延后到运行期、`node --check`。
- **学习者独立完成的证据**：
  - 独立判断 `if (false)` 内语法错误抛 `SyntaxError`、未定义函数抛 `ReferenceError`、静态导入语法错误文件时不打印入口第一行。

**第 1 章 Part 8 已通过（第 1 章语法结业）**（[讲义](01-08-read-pi-code.md)）。

- **讲过的内容**：对照真实 Pi Durable 示例 [13-chat.ts](../packages/durable/test/examples/13-chat.ts#L31-L45) 后 15 行串联第 1 章全部语法（对象字面量、`undefined` 占位、`===`/`&&`、单表达式箭头函数、链式 `?.`/`?.[0]`、三元 `? :`、`[...arr].reverse().map(...)`）；`await` 标为第 3 章 Part 8 引子。
- **学习者独立完成的证据**：
  - 独立答出 `[]?.[0]` 不报错且得 `undefined`、`undefined` 占位、`transcript.items` 原来为倒序；课堂纠正了 `[...transcript.items]` 的作用（`transcript.items` 本身就是数组，展开是为了浅拷贝防止 `.reverse()` 原地改乱原数组）并补入讲义「读者问答」。

**第 1 章 Part 7 已通过**（[讲义](01-07-modules.md)）。

- **讲过的内容**：具名导出/导入与 `as` 重命名、默认导出（不加括号）与命名空间导入 `import * as`、重导出 `export ... from`、相对路径（`./`、`../`）vs 裸导入（内置/`node_modules`）、CommonJS `require` 识别。
- **学习者独立完成的证据**：
  - 独立指出 `export default` 不能用 `{ run }` 导入（并提出改成具名导出），准确区分模块导入 `as` 与对象解构 `:`，并准确分辨相对路径与裸导入。

**第 1 章 Part 6 已通过**（[讲义](01-06-destructuring-spread.md)）。

- **讲过的内容**：对象解构重命名 `{ role: sender }`、默认值只在 `undefined` 时触发、参数解构 `= {}` 兜底、数组按位解构与剩余元素、`...` 展开从左到右覆盖及浅拷贝边界。
- **学习者独立完成的证据**：
  - 独立判断 `count: null` 配 `count = 0` 仍保留 `null`、`{ role: "assistant", ...a }` 中 `a.role` 覆盖前面、以及给 `show({ role })` 补 `= {}` 兜底；课堂补充确认了 `{ role: sender }` 只创建 `sender`（访问 `role` 报 `ReferenceError`），以及未加 `= {}` 时调用 `show()` 抛 `TypeError` 而非返回 `undefined`。

**第 1 章 Part 5 已通过**（[讲义](01-05-array-methods.md)）。

- **讲过的内容**：`map`/`filter`/`find`/`findIndex`/`some`/`every`/`join` 返回值与坑（`map` 大括号忘 `return`、`filter(Boolean)` 误删 `0` 和 `""`）、`sort()` 原地修改且默认字典序 vs `toSorted()`、`reduce` 传初始值。
- **学习者独立完成的证据**：
  - 独立预测 `nums.sort()` 输出 `[1, 20, 3]` 且原地修改原数组、`[1, 2].map((id) => { id: id })` 产出一排 `undefined`；课堂辨析了返回对象套 `({ id })` 与 `filter(...).map(...).join(...)` 中间插 `map` 的原因并补入讲义「读者问答」。

**第 1 章 Part 4 已通过**（[讲义](01-04-functions.md)）。

- **讲过的内容**：函数声明提升 vs 函数表达式/箭头函数、单表达式返回对象加小括号 `() => ({ ... })`、实参个数不校验与 `...rest`、默认参数仅在 `undefined` 时触发、`fn` 与 `fn()` 传值区别，以及纯 JS 函数无参数/返回值类型声明（引子：第 4 章 TypeScript）。
- **学习者独立完成的证据**：
  - 独立答出 `() => ({ ok: true })` 与 `() => { ok: true }` 的返回值区别、默认参数 `retry()`/`retry(undefined)`/`retry(null)`/`retry(0)` 的结果，以及去掉 `setTimeout(sayHi(), 100)` 中 `sayHi` 后的括号。
  - 课堂提问「JS 函数是否没有返回值类型声明」已回答并补入讲义「读者问答」。

**第 1 章 Part 3 已通过**（[讲义](01-03-control-flow.md)）。

- **讲过的内容**：`for...of`（遍历值）vs `for...in`（遍历键，数组得到字符串下标且可能扫出继承属性）、`switch` 共用块作用域（`case` 声明 `const` 需加 `{}`）、`&&`/`||`/`??` 返回决定结果的原值及默认值 `0`/`""` 踩坑。
- **学习者独立完成的证据**：
  - 独立说明 `switch` 共用块作用域导致 `SyntaxError` 及加 `{}` 解决。
  - 纠正 `||` 与 `??` 混淆后，独立答对 `false || "ok"` → `"ok"`、`false ?? "ok"` → `false`，并指出 `for...in` 改 `for...of` 解决下标字符串拼接问题。

**第 1 章 Part 2 已通过**（[讲义](01-02-objects-arrays.md)）。

- **讲过的内容**：对象简写与计算属性名、`.` vs `[]`、缺失键给 `undefined` 与 `?.`、`Object.hasOwn` vs `in`（引子：第 3 章原型链）、`Array.isArray`、负索引陷阱与 `.at(-1)`、`.length = 0` 清空、`slice` vs `shift`/`unshift`、`JSON.stringify` 对 `undefined` 的处理。
- **学习者独立完成的证据**：
  - 独立答出 `msg.key`、`msg[key]`、`msg.tags[-1]`、`msg.tags.at(-2)`、`msg.meta?.count`。
  - 独立答出 `typeof []`、`Array.isArray([])`、`history.length = 0`、`JSON.stringify` 中对象属性丢弃与数组转 `null` 的规则，以及 `slice(0, 2)` 的返回值 `[10, 20]`；学习者主动提出「数组底层也是对象」的判断，连同三种判键对比和 Java 类比原型链一起补入讲义「读者问答」。

**第 1 章 Part 1 已通过**（[讲义](01-01-variables.md)）。

- **讲过的内容**：`const`/`let`/`var` 块级作用域与暂时性死区（TDZ）、`const` 锁绑定不锁内容、`number` 双精度与 `NaN`、`undefined` vs `null`（`typeof null === "object"`）、`===` 对基础类型比值与对对象比身份、falsy 清单及 `[]`/`{}` 为真值。
- **学习者独立完成的证据**：
  - 独立预测块级作用域遮蔽输出为 `20 10`。
  - 经过辨析 `typeof`、`===` 与 `NaN` 特性后，独立写出正确的非法值判断 `if (input === null || Number.isNaN(input))`。
  - 课堂辨析已整理补入讲义「读者问答」（TDZ 查找链、`===` 比较规则、`null` 与 `"null"`）。

**开场 0.1 已通过。** 三题全部答对，学习者抓住了核心规则：每次请求都重发整段历史。

- 第 1 题答对：模型直接说「我不知道」时只有一次请求、两条消息（`system` + `user`）。
- 第 2 题先答缓存命中。缓存命中是重发的收益，根本原因是服务端不保存对话；message threads 是反例。已补进讲义的「读者问答」。
- 第 3 题答对：六条消息，每多一次工具调用，历史多两条。

**大纲重做。** 学习者否定了旧大纲，原因四条，老师同意：

1. 没有按语言的知识体系搭建，是把 Pi 用到的特性硬凑出来的清单。
2. 语法还没学，第 1 章就要求理解 parse first。
3. Pi 编码助手只是 harness 的一种应用，课程要讲的是 harness 源码怎样工作，Durable 要进主线。
4. TypeScript 不能排在 harness 后面：`agent.ts:83` 的 `Omit<...> & {...}` 这类写法在读 harness 的主线上，绕不开。

新顺序是语法 → 运行机制 → 语言规则 → TypeScript → harness → 改造。Durable 的 12 个自带例子（04、11、12、13、16、20、26、32、40、44 以及 00、01）已在本机跑通。

**学习者对讲义的要求**（已记入带教约定）：

- 读完一节要有增量，不要泛泛的字数。
- 语法分主线和引子：不重要的先简单介绍，留一个引子说明哪一章回来讲，不懂再翻回去。
- 简单的概念快点讲，一个概念不要写一大堆文件。
- 小决定由老师自己定，不要每一步都停下来问。

**环境**：`npm run build:offline` 已在本机构建全部包，Durable 的例子用 `node --conditions=source --experimental-strip-types test/examples/<名字>.ts` 在 `packages/durable` 下运行，不需要 API key。

## 此前课程记录

- 学习者已用自己的话概括了 **codemode** 的作用：模型可以把多个工具操作写进一段 JavaScript，一次调用执行这段脚本。
- 老师在 Pi `v1.8.0` 中演示过**切换会话分支**。两个分支分别把海报写成蓝色、红色。切回蓝色会话后，指令是「用蓝色背景」，文件里仍是红色。[对应的会话源码](../packages/coding-agent/src/core/session-manager.ts)
- 已经讲过对象、`await` 和 TS 的类型声明，但都是零散提到的，不算学过。第 1 章、第 3 章、第 4 章会正式讲。
- 旧热身课（把 `Pi` 改成 `ready`）的讲义和例子已删除：学习者反馈它的信息量偏低，作答内容是 `console.log("ready")`。
