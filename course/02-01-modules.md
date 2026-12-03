# 第二章 · JavaScript / Part 1 · 两个文件，一份计数

一个 Node 服务把处理请求和写审计日志拆在两个文件里。两个文件都导入 `nextId()`。请求处理器刚取过 1，审计日志接着取号，得到 1 还是 2？

上一章见过 `cli.ts` 从另一个文件导入 `main`。这次给被导入的函数加上一点状态，让两种理解产生不同的输出。读完应当能画出这份状态放在哪里，并判断谁的下一次调用会改变它。

## 先预测，再运行

把下面三个文件放在同一目录。`.mjs` 让 Node 按 ES 模块的规则运行它们，无需安装依赖。

**sequence.mjs**

```js
let id = 0;

export function nextId() {
  id += 1;
  return id;
}
```

`export` 公开了 `nextId`。`id` 留在这个模块里，其他文件可以调用 `nextId()` 来改变它。

**audit.mjs**

```js
import { nextId } from "./sequence.mjs";

export function writeAudit() {
  console.log("audit", nextId());
}
```

**api.mjs**

```js
import { nextId } from "./sequence.mjs";
import { writeAudit } from "./audit.mjs";

console.log("request", nextId());
writeAudit();
console.log("request", nextId());
```

先写下你预计的三个数，再运行 `node api.mjs`。从入口 `api.mjs` 出发，有两条路能走到取号函数：

```text
api.mjs ──────────────────┐
                          ├──→ sequence.mjs 里的 nextId() ──→ id
api.mjs ──→ audit.mjs ────┘
```

两条路在同一个 `sequence.mjs` 汇合。这次运行中，Node 只初始化这份模块一次，所以 `let id = 0` 执行一次。`import { nextId }` 让调用方可以用这个名字调用导出的函数。每次执行 `nextId()`，函数都回到定义它的模块里读写 `id`。

| 运行到哪一步 | 调用前的 `id` | 打印结果 |
| --- | --- | --- |
| 请求处理器第一次取号 | 0 | `request 1` |
| 审计日志取号 | 1 | `audit 2` |
| 请求处理器再次取号 | 2 | `request 3` |

只改一个条件：把 `let id = 0` 移进 `nextId()` 的第一行。两个文件仍调用同一个函数，但现在每次进入函数都会执行初始化，三次取号都会得到 1。判断状态能活多久，要看**创建它的那行代码何时执行**。

## 对照 Pi 的一个实际用途

Pi 的终端界面要记住当前是否启用了 Kitty 键盘协议，因为这会影响某些按键该怎样解释。按键模块中有这样几行：

```ts
let _kittyProtocolActive = false;

export function setKittyProtocolActive(active: boolean): void {
	_kittyProtocolActive = active;
}
```

例子里的 `id` 在这里换成了一个布尔值。终端检测到协议已启用时，从另一个文件调用 `setKittyProtocolActive(true)`。之后解析按键的函数可以直接读取模块里的 `_kittyProtocolActive`。留意这个设计选择：值由终端代码更新，但负责保存它的变量在按键模块里。[状态的定义](../packages/tui/src/keys.ts#L25) · [终端更新状态](../packages/tui/src/terminal.ts#L332) · [解析按键时读取状态](../packages/tui/src/keys.ts#L1389)

## 留给你的设计题

现在需求变了：每个会话内部从 1 连续编号。同一个 Node 进程先收到甲的一条消息，再收到乙的一条，最后又收到甲的一条。

这三条消息各该拿几号？沿用当前 `sequence.mjs` 会打印哪三个号？如果只让你决定一件事——**什么时候创建一份新的计数**——你会选哪个时刻？用自然语言回答就够了。下一 part 用函数参数和对象实现这个决定。
