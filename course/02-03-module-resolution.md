# 第 2 章 Part 3 Node 怎样找到文件（含直接跑 `.ts`）

这一课属于[第 2 章 · 运行机制](README.md#第-2-章--运行机制)。解决两个每天都会遇到的问题：Node 看到一条 `import` 时怎么在硬盘上定位文件，以及 Node 直接运行 `.ts` 时到底做了什么。

## 1 三类导入路径，三条查找路线

| 写法 | 属于哪一类 | Node 去哪里找 | 后缀能省吗 |
|---|---|---|---|
| `import "node:fs/promises"` | 内置模块 | Node 自带标准库（不走硬盘 `node_modules`） | 无后缀 |
| `import "./sequence.mjs"` | 相对导入（`./` 或 `../`） | 从**当前文件所在目录**起步 | 原生 ESM **必须写全后缀**，也不自动补 `/index.mjs` |
| `import "@earendil-works/pi-ai/models"` | 裸导入（包名） | 从当前目录逐级向上找 `node_modules` | 看对方 `package.json` 的 `"exports"` |

## 2 `.mjs`、`"type": "module"` 与 `"exports"` 条件

- **文件按哪种模块规则解析**：`.mjs` 强制按 ESM，`.cjs` 强制按 CommonJS；`.js` 往上找最近一份 `package.json` 里的 `"type"` 字段——Pi 根目录 [package.json](../package.json#L4) 写了 `"type": "module"`。
- **包里的子路径映射**：看 [packages/durable/package.json](../packages/durable/package.json#L8-L14)：
  ```json
  "exports": {
  	".": {
  		"source": "./src/index.ts",
  		"import": "./dist/index.js"
  	}
  }
  ```
  1. 平时导入 `@earendil-works/pi-durable` 命中 `"import": "./dist/index.js"`（构建产物）。
  2. 加上 `--conditions=source` 后，优先命中 `"source": "./src/index.ts"`——这就是本课程跑 Durable 例子直接走源码的原因。

> **引子 · `tsconfig` 与打包器** TypeScript 工程和 Vite/esbuild 这类打包器可以配置允许省略后缀或路径别名，那是工具链行为，原样交给 Node 跑要遵守 Node 的路径规则。

## 3 Node 直接运行 `.ts`：只删类型，不做检查

Node 支持直接运行 `.ts`（类型擦除 / strip-only 模式），做法极其简单：**把 `: number`、`interface`、`import type` 原地替换成空格，保留行号后交给 V8 当 JS 跑**。

两条直接后果（`AGENTS.md` 里「只用可擦除 TS 语法」正是因为这个）：

1. **运行期完全不做类型检查。** 下面的代码把字符串 `"1"` 强行伪装成数字传给 `(a: number, b: number)`，Node 一样跑得通，输出 `"12"`：
   ```ts
   function add(a: number, b: number): number {
   	return a + b;
   }
   console.log(add("1" as unknown as number, 2)); // "12"
   ```
   类型检查必须单独跑 `tsc --noEmit`（即仓库里的 `npm run check`）。
2. **需要生成新代码的 TS 语法会直接报解析错。** 比如 `enum Role { User }` 没法靠原地挖空类型变成合法 JS，Node 直接抛 `SyntaxError [ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX]: TypeScript enum is not supported in strip-only mode`。

## 4 第 2 章综合预测（验收题）

不运行代码，直接回答：

1. 在一个空目录里建 `main.mjs`，第一行写 `import { nextId } from "./sequence";`（同目录下有 `sequence.mjs`，故意漏写了 `.mjs`）。运行 `node main.mjs` 会成功吗？为什么？
2. 对比 `13-chat.ts` 里的这两行导入，为什么第一行不用写 `.ts`/`.js` 后缀，第二行要写全？
   ```ts
   import { createModels } from "@earendil-works/pi-ai/models";
   import { section } from "../../src/index.ts";
   ```
3. 把 `enum Role { User }` 写进 `demo.ts`，分别跑 `tsc --noEmit` 和 `node demo.ts` 时结果一样吗？如果把 `enum` 换成带类型标注但传错参数类型的 `add("1", 2)`（假设绕过编译检查），`node` 跑它时会报类型错误吗？
4. **第 2 章收官多文件预测**：`entry.mjs` 内容是：
   ```js
   console.log("boot");
   import { inc } from "./counter.mjs";
   console.log(inc());
   ```
   而 `counter.mjs` 末尾有一段死代码：
   ```js
   export function inc() { return 1; }
   if (false) {
   	const bad = ;
   }
   ```
   运行 `node entry.mjs` 时，`"boot"` 会打印吗？按「解析 → 模块图 → 执行」的顺序说明原因。

### 答案

1. **不会，直接报错** `Error [ERR_MODULE_NOT_FOUND]`。原生 Node ESM 不会替相对导入猜测或补全 `.mjs`/`.js` 后缀，必须写 `import { nextId } from "./sequence.mjs";`。
2. 第一行是裸导入，Node 去 `node_modules/@earendil-works/pi-ai/package.json` 的 `"exports"` 里找 `./models` 对应的文件路径；第二行是相对导入，Node 按磁盘真实路径查找，必须写全后缀。
3. 不一样。`tsc --noEmit` 允许 `enum`；但 `node` 直接跑 `demo.ts` 只做类型擦除，遇到 `enum` 直接抛 `SyntaxError [ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX]`。至于传错类型的 `add("1", 2)`，`node` 擦掉 `: number` 后按普通 JS 跑，完全不报类型错，算出 `"12"`。
4. **不会**。启动时先解析整棵静态模块树，链接到 `counter.mjs` 时在解析阶段就发现死分支里的 `SyntaxError`，`entry.mjs` 一行都不会执行。
