# 第 1 章 Part 5 数组方法

这一课属于[第 1 章 · 语法](README.md#第-1-章--语法)。后端常用 Java Stream、Python 推导式或 Go 循环处理集合，JS 直接把常用遍历变换方法挂在数组上，不用先转成流。

## 1 只读变换与查找（不改原数组）

这几个方法都不动原数组，全部返回新数组、单个元素或布尔值：

| 方法 | 作用 | 找不到 / 空数组时返回 |
|---|---|---|
| `arr.map(fn)` | 一对一映射成新数组（长度不变） | `[]` |
| `arr.filter(fn)` | 保留回调返回真值（truthy）的项 | `[]` |
| `arr.find(fn)` | 返回第一个满足条件的项 | `undefined` |
| `arr.findIndex(fn)` | 返回第一个满足条件的下标 | `-1` |
| `arr.some(fn)` / `arr.every(fn)` | 是否至少一个满足 / 是否全部满足（短路） | `false` / `true` |
| `arr.join(sep)` | 用分隔符拼成字符串（默认 `,`） | `""` |

三个高频陷阱：

1. **`map` 忘了 `return` 就产出一整排 `undefined`。** 箭头函数写大括号 `{ ... }` 后必须显式写 `return`：
   ```js
   const bad = items.map((x) => { x.role });        // [undefined, undefined, ...]
   const ok  = items.map((x) => x.role);            // ["system", "user", ...]
   ```
   （这就是开场讲义里看到过的一行：`messages.map((message) => message.role)`。）
2. **`filter(Boolean)` 会把 `0` 和 `""` 一并滤掉。** 想只剔除 `null` 和 `undefined`，必须写 `(x) => x !== null && x !== undefined`（或 `x != null`，这是少数允许用 `!= null` 的简写，但工程里写全更清晰）。
3. **`join()` 不传参默认用英文逗号 `,` 拼接。** 无缝拼要传空字符串 `join("")`；数组里的 `null` 和 `undefined` 在 `join` 时会变成空串（`[1, undefined, 2].join("|")` → `"1||2"`）。

## 2 原地排序陷阱：`sort()` vs `toSorted()`

`sort()` 是数组方法里最容易把后端坑惨的两个地方合体：

1. **它直接原地修改原数组**（同时返回原数组引用）。
2. **不传比较函数时，一律先把元素转成字符串按 UTF-16 字典序排！**

```js
[10, 2, 1].sort();                     // [1, 10, 2]（"10" 排在 "2" 前面！）
[10, 2, 1].sort((a, b) => a - b);      // [1, 2, 10]（升序，改了原数组）
[10, 2, 1].toSorted((a, b) => a - b);  // [1, 2, 10]（不改原数组，Node 20+ 原生支持）
```

比较函数 `(a, b) => ...` 的规则：返回负数表示 `a` 在 `b` 前，正数表示 `b` 在 `a` 前，`0` 保持相对顺序（稳定排序）。

## 3 聚合：`reduce`

`arr.reduce((acc, item) => ..., initialValue)` 把数组从左到右折叠成单个值：

```js
const totalTokens = messages.reduce((sum, msg) => sum + msg.tokens, 0);
```

- **永远传第二个参数（初始值 `0`、`{}` 等）。** 省略初始值时，遇到空数组 `[]` 会直接抛 `TypeError: Reduce of empty array with no initial value`。
- 能用 `for...of` 或 `filter`/`map` 一眼读清的逻辑，不要硬拧成多层嵌套 `reduce`。

> **引子 · 第 1 章 Part 6** `map` 和 `filter` 回调里常见 `({ role }) => role` 这种直接拆字段的写法，下一节讲解构与展开。

> **引子 · 第 3 章 Part 1** `map` / `filter` / `slice` 造出的新数组里，每个对象元素依然和原数组共享同一份内存引用，改里面某个字段两边都会变，第 3 章 Part 1 展开。

## 4 验证判断

不运行代码，直接答出结果或指出错在哪：

1. 已知 `const nums = [3, 20, 1];`，下面两行各自打印什么？
```js
console.log(nums.sort());
console.log(nums);
```
2. 下面这行本意是把 `[1, 2]` 变成 `[{ id: 1 }, { id: 2 }]`，实际输出是什么？怎么改？
```js
const rows = [1, 2].map((id) => { id: id });
```
3. 用一句话链式调用（不写 `for` 循环）：从 `messages = [{ role: "system", text: "hi" }, { role: "user", text: "q1" }, { role: "assistant", text: "a1" }]` 里筛选出 `role !== "system"` 的消息，并把它们的 `role` 用 `"|"` 拼成字符串 `"user|assistant"`。

### 答案

1. `[ 1, 20, 3 ]` 和 `[ 1, 20, 3 ]`（按字符串字典序排，且原地修改了 `nums`）。
2. `[undefined, undefined]`。这里要返回一个对象字面量，不能删大括号，应套一层小括号：`(id) => ({ id: id })`（简写 `({ id })`），或者写 `{ return { id }; }`。
3. `messages.filter((m) => m.role !== "system").map((m) => m.role).join("|")`。

## 读者问答

### 为什么 `filter(...)` 之后不能直接 `.join("|")`，中间必须插一步 `.map(...)`？

`messages` 里的每一项是对象 `{ role, text }`。`filter` 只删掉不要的项，留下来的依然是对象数组；直接对对象调用 `.join("|")` 时，JS 会把每个对象转成默认字符串，输出 `"[object Object]|[object Object]"`。所以要先用 `.map((m) => m.role)` 把对象数组压成字符串数组 `["user", "assistant"]`，再用 `.join("|")` 拼起来。
