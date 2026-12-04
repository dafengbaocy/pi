# 1.2.1 · 两个文件，一份计数

这一课讲两条规则：模块只求值一次，导入拿到的是活绑定。它在大纲里出现两次：[第 1 章 Part 7](README.md#第-1-章--语法) 把它当模块写法的练习，[第 2 章 Part 2](README.md#第-2-章--运行机制) 解释为什么两个文件拿到的是同一份计数。

一个 Node 服务把处理请求和写审计日志拆在两个文件里。两个文件都导入 `nextId()`。请求处理器刚取过 1，审计日志接着取号，得到 1 还是 2？

函数调用本身不是重点。这里加的条件是：两个文件都调用 `nextId()`。读完应当能指出计数存在哪里，并预测每次调用会拿到几号。

## 先预测，再运行

例子已经放进仓库。为了看清谁持有计数，我把负责取号、写日志和发起调用的代码各放在一个文件里。

- `sequence.mjs` 保存 `id`，用 `export` 公开取号函数 `nextId()`。调用者通过这个函数改变计数。[取号模块](examples/02-01-modules/sequence.mjs)
- `audit.mjs` 用 `import` 接入 `nextId()`，在 `writeAudit()` 运行时取一个号。[审计日志](examples/02-01-modules/audit.mjs)
- `api.mjs` 是入口。它先自己取一次号，再调用 `writeAudit()`，最后自己再取一次。[入口](examples/02-01-modules/api.mjs)

先猜三行各会打印几号，然后在仓库根目录运行。这个例子只需要 Node。

```sh
node course/examples/02-01-modules/api.mjs
```

命令里的路径指定入口。`.mjs` 告诉 Node 按 ES 模块的规则加载文件。每遇到一条 `import`，Node 就按里面的路径找到要加载的模块。比如 `./sequence.mjs` 里的 `./` 表示从写这条 `import` 的文件所在目录找。

## 顺着调用看

从入口出发，有两条路能走到取号函数。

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

## 只改一行，再猜一次

试着把 `let id = 0;` 从文件顶层移到 `nextId()` 函数体的开头。改完先猜三次取号的结果，再跑同一条命令验证。[修改计数初始化的位置](examples/02-01-modules/sequence.mjs#L1)

<details>
<summary>验证后看解释</summary>

两个文件仍调用同一个函数。现在每次进入函数都会重新执行 `let id = 0;`，所以三次都拿到 1。判断计数能保留多久，先找**初始化它的那行代码何时执行**。

</details>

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

这三条消息各该拿几号？如果沿用最初的模块计数，会拿到哪三个号？**什么时候应该创建一份新的计数？** 用自然语言回答就够了。第 2 章会用对象和闭包给每个会话保存一份状态。

## 读者问答

### `.mjs` 和 `.js` 的文件后缀有什么区别？

两种文件里写的都是 JavaScript。后缀影响的是 Node 用哪套模块规则来加载文件。

- `.mjs` 明确指定使用 ES 模块，也就是这节课用 `import` 和 `export` 的规则。
- `.js` 先看从文件所在目录往上找到的最近一份 `package.json`。`"type": "module"` 指定 ES 模块，`"type": "commonjs"` 指定 CommonJS（常用 `require` 和 `module.exports`）。没有明确指定时，新版 Node 还会检查普通 `.js` 文件里有没有 `export` 等 ES 模块语法。

比如在 Pi 仓库里，把 `sequence.mjs` 改名成 `sequence.js`，同时更新另外两个文件里的 `import` 路径，仍会按 ES 模块加载，因为仓库根目录已经写了 `"type": "module"`。课程例子用 `.mjs`，这样即使把三个文件单独放到空目录，也不用另外准备 `package.json`。[Pi 的 package.json](../package.json#L4)
