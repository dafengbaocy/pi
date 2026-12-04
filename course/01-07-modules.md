# 第 1 章 Part 7 模块（import / export 语法）

这一课属于[第 1 章 · 语法](README.md#第-1-章--语法)。跳过「为什么拆文件」的工程常识，只讲 JS 的 ES 模块（ESM）导入导出语法，以及和老代码 CommonJS 的区分。

## 1 具名导出与导入（工程主力）

```js
// sequence.mjs
export const START = 1;
export function nextId() { ... }
```

```js
// api.mjs
import { START, nextId as getNext } from "./sequence.mjs";
```

- 一个文件可以有多个具名导出（`export`）。
- 导入方必须用**花括号 `{ ... }`**，且名字要和导出名一致；需要改本地名字时用 **`as`**（注意：模块导入用 `as` 重命名，**不要**写成对象解构的冒号 `:`）。

## 2 默认导出与命名空间导入

```js
// runner.mjs
export default function run() { ... }
```

```js
// main.mjs
import startTask from "./runner.mjs";     // 默认导入：不写花括号，本地名字随便起
import * as seq from "./sequence.mjs";    // 命名空间导入：把全部导出装进 seq 对象
```

- 每个文件最多只能有一个 `export default`。
- Pi 和多数现代 TS 仓库偏爱**具名导出**，少用 `default`，因为具名导出方便跨文件全局重命名和静态查找。

## 3 重导出（汇总入口常见写法）

在库的入口文件（如 `index.ts`）里，常见不经过本地变量、直接把子模块的导出转发出去：

```js
export { nextId } from "./sequence.mjs";
export * from "./helpers.mjs";          // 转发全部具名导出（不会转发 default）
```

## 4 路径规则与老写法识别

- **相对路径**：以 `./` 或 `../` 开头，指当前文件所在目录或上级目录；原生 Node 里要写全后缀（如 `./sequence.mjs`）。
- **裸导入**：不带 `./`（如 `"node:fs/promises"`、`"zod"`），Node 会去内置模块或 `node_modules` 里找。
- **老代码里的 CommonJS**：读老项目会遇到 `const fs = require("node:fs");` 和 `module.exports = ...`，新代码统一写 `import` / `export`。

> **引子 · 第 2 章 Part 2** 同一个模块被两个文件同时导入时，模块顶层代码只执行一次、共享同一份状态（实操见 [02-01-modules.md](02-01-modules.md) 与 [api.mjs](examples/02-01-modules/api.mjs)），第 2 章专门拆解运行机制。

> **引子 · 第 4 章** TypeScript 里会见到 `import type { AgentMessage } from "./types.js"`，只导入编译期类型，运行前会被删掉。

## 5 验证判断

不运行代码，直接回答：

1. 如果 `runner.mjs` 写的是 `export default function run() {}`，另一个文件写 `import { run } from "./runner.mjs"` 对不对？怎么改？
2. 把下面两行的重命名语法对比清楚：哪行用 `as`，哪行用 `:`，写反了分别会怎样？
```js
import { role as sender } from "./msg.mjs";
const { role: sender } = msg;
```
3. 下面两行导入，不用查文档，怎么一眼区分哪个找本地文件、哪个找内置或第三方包？
```js
import { readFile } from "node:fs/promises";
import { nextId } from "./sequence.mjs";
```

### 答案

1. 不对。`export default` 导出的函数没有名字绑定，导入不能加花括号——要么改成 `import run from "./runner.mjs";`，要么把导出端改成具名导出 `export function run() {}`（推荐后者，符合 Pi 风格）。
2. 模块导入用 `as` 重命名，对象解构用 `:` 重命名（`const { role: sender } = msg`）。导入里写 `:` 直接报 `SyntaxError`；解构里写 `as` 同样报 `SyntaxError`。
3. 相对路径以 `./` 或 `../` 开头（`./sequence.mjs`），在当前目录找本地文件；不带 `./` 的裸名字（`"node:fs/promises"`）去 Node 内置模块或 `node_modules` 里找。
