# 第 1 章 Part 1 变量、基础类型与相等判断

这一课属于[第 1 章 · 语法](README.md#第-1-章--语法)。跳过和其他语言通用的赋值、四则运算，只讲 JavaScript 在变量声明、基础类型和真值判断上和 Java / Go / Python 不同的规则。

## 1 `const`、`let` 与 `var`

现代 JS 默认用 `const`，需要重新赋值才用 `let`。`var` 是历史遗留，只在老代码里会见到：

| 关键字 | 作用域 | 重新赋值 | 声明前读取 |
|---|---|---|---|
| `const` | 块级（`{}` 内） | 禁止 | `ReferenceError`（暂时性死区） |
| `let` | 块级（`{}` 内） | 允许 | `ReferenceError`（暂时性死区） |
| `var` | 函数级（会漏出 `if`/`for` 块） | 允许 | 静默拿到 `undefined`（变量提升） |

三条实际规则：

1. **`const` 锁变量绑定，不锁对象内容。** 相当于 Java 的 `final` 引用或 Go 里指针地址不变、指向的 slice 可改：`const list = []; list.push(1);` 合法，`list = []` 抛 `TypeError`。
2. **`const` 必须带初值。** `const limit;` 在解析阶段直接报 `SyntaxError`；`let limit;` 合法，值为 `undefined`。
3. **块级生命周期与暂时性死区（TDZ）。** 进入 `{}` 时，`let`/`const` 的名字已经占用当前作用域，但在执行到声明那一行前处于「未初始化」状态，提前读取直接抛 `ReferenceError: Cannot access 'x' before initialization`——既不像 `var` 返回 `undefined`，也不会去外层找同名变量。

```js
const x = "outer";
if (true) {
	console.log(x); // 直接 ReferenceError，不会读到外层的 "outer"
	const x = "inner";
}
```

## 2 基础类型与两个空值

JS 常用基础类型五个：`number`、`string`、`boolean`、`undefined`、`null`（另有两个少用的 `bigint` 和 `symbol`）。

- **只有一种数字类型 `number`（IEEE 754 双精度浮点）。** 没有 `int` / `float` 之分：`1 / 2 === 0.5`，`0.1 + 0.2 !== 0.3`，整数安全范围到 `Number.MAX_SAFE_INTEGER`（$2^{53} - 1$）。无法转成有效数字的运算得到 `NaN`，注意 `NaN === NaN` 是 `false`，判断要用 `Number.isNaN(v)`。需要任意精度整数时用 `BigInt`（如 `10n`）。
- **字符串不可变，三种引号。** `'...'` 和 `"..."` 完全等价；反引号 `` `...` `` 支持 `${expr}` 插值和直接换行。
- **两个空值：`undefined` 与 `null`。**
  - `undefined` 表示「没给」：未初始化的 `let`、函数没传的形参、对象上不存在的键、没有 `return` 值的函数返回值，全都是 `undefined`。
  - `null` 表示「显式置空」：代码主动写下的空值（常见于 JSON 或数据库字段）。
  - 历史 bug：`typeof null === "object"`，判断一个值是不是 `null` 直接用 `v === null`。

> **引子 · 第 4 章** 在 TypeScript 里，可选属性 `x?: number` 对应缺失/`undefined`，而接口里明确的空值常写成 `| null`，第 4 章讲两者怎样在类型里区分。

## 3 `===` 与真值表

JS 有两套相等运算符：`==` 会在比较前做隐式类型转换（`1 == "1"`、`0 == false`、`"" == false` 全为 `true`），工程代码一律用严格相等 `===` 和 `!==`（先比类型，类型不同直接 `false`）。

> **引子 · 第 3 章** `===` 对基础类型按值比较，对对象和数组比的是引用身份（`[] === []` 为 `false`），第 3 章 Part 1 展开。

条件判断（`if`、`while`、`!`、`&&`、`||`）里，整个 JS 语言只有这几个假值（falsy）：

`false`、`0`（含 `-0`、`0n`）、`""`、`null`、`undefined`、`NaN`

**其余全是真值（truthy）——包括空数组 `[]` 和空对象 `{}`。** 从 Python 转过来最容易踩这一条：`if (items)` 在 `items` 是 `[]` 时分支照样进入，要判空必须检查 `items.length === 0`。

## 4 验证判断

不运行代码，直接说出每段的结果或报错阶段（解析期 / 运行期）：

1. 下面两段分别打印什么，还是报错？

```js
let count = 1;
{
	console.log(count);
	let count = 2;
}
```

```js
const items = [];
if (items) {
	console.log("enter");
}
console.log(items === []);
```

2. 写出 `1 / 2`、`typeof null`、`NaN === NaN`、`Boolean({})` 各自的结果。
3. 如果 `items` 可能是 `undefined`、`null` 或数组，`if (items)` 能不能只让非空数组进入分支？不行的话怎么改写这个条件？

### 答案

1. 第一段抛 `ReferenceError: Cannot access 'count' before initialization`。进入 `{` 时，`let count = 2` 已经把 `count` 占成当前块的局部变量，在执行到赋值前处于 TDZ，不会去读外层的 `1`。第二段打印 `enter` 和 `false`：`[]` 为真值所以进 `if`，但两次 `[]` 分别建了两个数组对象，`===` 比对引用身份得到 `false`。
2. `0.5`、`"object"`、`false`、`true`。
3. 不能，`[]` 是真值会误进分支。直接写 `items.length > 0` 也不行，因为 `items` 是 `undefined` 或 `null` 时读 `.length` 会抛 `TypeError`。应写 `if (items && items.length > 0)`（先用真值排除 `undefined`/`null`，再检查长度）。

## 读者问答

### 为什么代码块里前面读 `count`、后面才写 `let count = 2`，不会像 Go 那样先读到外层的 `1`？

Go 是在执行到 `:=` 那一行才在当前块创建新变量；JS 的 `let` 和 `const` 作用域覆盖**整个 `{}` 块**，刚跨进 `{` 就把 `count` 绑定成块内变量了：

```text
进入 { ──→ 内层 count 已被占用（未初始化，TDZ）
  │
  ├──→ console.log(count)  ← 命中内层 count，直接 ReferenceError
  │
  └──→ let count = 2       ← 到这里才初始化完成
```

把块里的 `let count = 2` 删掉，内层不再声明 `count`，`console.log(count)` 才会顺着作用域链向外读到 `1`。

### `===` 什么时候比值，什么时候比内存身份？`null` 和 `"null"` 一样吗？

不一样，两条别混：

- **`===` 分两类**：基础类型（`number`、`string`、`boolean`、`null`、`undefined`）直接**比值**；对象和数组（`{}`、`[]`）才**比内存身份**。`NaN === NaN` 为 `false` 是 IEEE 754 浮点标准规定，跟内存地址无关，要用 `Number.isNaN(v)`。
- **`null` 是关键字（空值），`"null"` 是四个字符的字符串。** `typeof null` 返回 `"object"`，所以 `typeof input === "null"` 永远是 `false`，判空直接写 `input === null`（不加引号）。
