# 第 1 章 Part 2 对象与数组

这一课属于[第 1 章 · 语法](README.md#第-1-章--语法)。假设你已经用过 Java `Map`/`List`、Go `map`/slice 或 Python `dict`/`list`，这里只讲 JS 对象和数组特有的语法写法和踩坑规则。

## 1 对象字面量

JS 对象在运行时就是一张动态键值表，可随时新增或删除字段（`obj.extra = 1; delete obj.extra;`）：

```js
const role = "user";
const field = "tokens";

const msg = {
	role,             // 属性简写：等价于 role: role
	text: "hello",
	[field]: 128,     // 计算属性名：键是变量 field 的值 "tokens"，不是 "field"
	1: "one",         // 数字键会自动转成字符串："1"
};
```

读属性的几条硬规则：

- **`.` 取字面名，`[]` 才求变量值。** `msg.field` 去找名叫 `"field"` 的键（这里拿到 `undefined`）；`msg[field]` 才先算出 `"tokens"` 再去取值（拿到 `128`）。`msg[1]` 和 `msg["1"]` 读的是同一个键。
- **读缺失属性不报错，返回 `undefined`。** 不像 Python `dict["missing"]` 抛 `KeyError`，JS 静默给 `undefined`；只有对 `undefined` 或 `null` 继续点下一层（`msg.meta.tokens`）才会抛 `TypeError`。
- **可选链 `?.` 防多层读炸。** `msg.meta?.tokens`：左边是 `null` 或 `undefined` 时直接短路返回 `undefined`。
- **区分「字段不存在」和「字段值就是 `undefined`」：** 下表用三种写法分别去测试三个对象——① 显式写了 `{ a: undefined }`（查 `"a"`）、② 空对象 `{}`（查 `"a"`）、③ 空对象 `{}`（查内置方法 `"toString"`）：

| 写法 | 对象 `{ a: undefined }` 查 `"a"` | 空对象 `{}` 查 `"a"` | 空对象 `{}` 查 `"toString"` |
|---|---|---|---|
| `obj.k !== undefined` | `false` | `false` | `true`（能调到继承来的 `toString`） |
| `"k" in obj` | `true` | `false` | `true`（自己和继承来的都算） |
| `Object.hasOwn(obj, "k")` | `true` | `false` | `false`（只算自己亲手写的键） |

判断一个未知输入对象自身有没有某个键，用 `Object.hasOwn(obj, key)` 最干净。

> **引子 · 第 3 章** Java 里空类也会默认继承 `Object` 从而拥有 `toString()`；JS 的 `{}` 也一样，会从语言内置的根对象继承 `toString` 等方法，这条查找链叫**原型链**（第 3 章 Part 5 展开）。

> **引子 · 第 4 章** 运行时 JS 对象可以随意增删字段；TypeScript 只是在编译期检查形状，不让乱塞未声明的字段。

> **引子 · `Map` 与 `Set`** 用 `{}` 当动态哈希表时键只能是字符串（或 Symbol）且会受继承来的键名（如 `"toString"`）干扰；需要任意类型作键、保插入顺序或高频增删时，JS 标准库有 `new Map()` 和 `new Set()`。

## 2 数组

JS 数组长度动态、元素类型不限，几个和 Python / Go / Java 不同的地方：

- **不要用 `typeof` 判数组。** `typeof [] === "object"`，判断是不是数组必须用 `Array.isArray(x)`。
- **负索引是坑：`arr[-1]` 不是倒数第一个元素。** JS 方括号没有 Python 的负索引切片语法，`arr[-1]` 是在对象上找名叫 `"-1"` 的属性，结果返回 `undefined`。取末尾元素用 `arr.at(-1)` 或 `arr[arr.length - 1]`。越界读取（如 `arr[999]`）同样静默返回 `undefined`。
- **`.length` 可写。** 即使数组用 `const` 声明，`arr.length = 0;` 也会直接把原数组清空；改小会把尾部元素截断。
- **收尾 / 头部增删：** `push(x)` / `pop()` 操作尾部（O(1)）；`unshift(x)` / `shift()` 操作头部，会整体挪动元素（O(n)）。空数组 `pop()` / `shift()` 返回 `undefined`。
- **只读切片 vs 原地修改：**
  - `arr.slice(start, end)` 返回新数组（左闭右开，支持负数如 `arr.slice(-2)`），**不改原数组**。
  - `arr.splice(start, deleteCount, ...items)` **原地修改**原数组，别拼混。
  - `arr.includes(v)` 判断是否包含元素，内部能正确识别 `NaN`（`[NaN].includes(NaN)` 为 `true`）。

> **引子 · 第 1 章 Part 5** 把数组整批变换、过滤或拼成字符串的高阶方法（`map`、`filter`、`find`、`join`）在 Part 5 讲。

> **引子 · 第 1 章 Part 6** `const { role } = msg` 和 `{ ...msg, role: "assistant" }` 的解构与展开在 Part 6 讲。

> **引子 · 第 3 章** 对象和数组赋值、传参、`slice()` 复制的都是引用（浅拷贝只复制第一层），第 3 章 Part 1 展开。

## 3 枚举与 JSON

- `Object.keys(obj)`、`Object.values(obj)`、`Object.entries(obj)`：分别返回对象**自身可枚举属性**的键数组、值数组和 `[key, value]` 二维数组（不会把原型上的 `toString` 扫出来）。
- `JSON.stringify(val)` / `JSON.parse(str)`：和 HTTP / 持久化存储打交道时常用。有个静默行为要注意：**`JSON.stringify` 会把对象里值为 `undefined` 的属性整条删掉，而数组里的 `undefined` 会被转成 `null`**。

```js
JSON.stringify({ a: 1, b: undefined, c: null }); // '{"a":1,"c":null}'
JSON.stringify([1, undefined, 3]);               // '[1,null,3]'
```

## 4 验证判断

不运行代码，直接答出结果或写法：

1. 已知：
```js
const key = "role";
const msg = { role: "user", tags: ["a", "b"] };
```
说出 `msg.key`、`msg[key]`、`msg.tags[-1]`、`msg.tags.at(-1)`、`msg.meta?.count` 各自的结果。

2. 说出 `typeof []`、`Array.isArray([])`、`JSON.stringify({ x: 1, y: undefined, z: [undefined] })` 各自的结果。

3. 已知 `const history = ["a", "b", "c"];`：
   - 怎么在不重新赋值 `history` 的前提下，把原数组原地清空？
   - 如果要保留 `history` 不变，只拿一个去掉第一项 `"a"` 的新数组，写哪一个方法调用？

4. 为什么 `"toString" in {}` 是 `true`，而 `Object.hasOwn({}, "toString")` 是 `false`？

### 答案

1. `undefined`、`"user"`、`undefined`、`"b"`、`undefined`。
2. `"object"`、`true`、`{"x":1,"z":[null]}`（对象里值为 `undefined` 的键会被整条丢弃，数组里的 `undefined` 会变成 `null`）。
3. 原地清空写 `history.length = 0;`；保留原数组拿去掉首项的新数组写 `history.slice(1)`（`shift` 会原地修改，`unshift` 是在头部插入）。
4. `in` 既查对象自己也查从根对象继承来的 `toString`，而 `Object.hasOwn` 只查 `{}` 自己亲手写的键。

## 读者问答

### 第 1 节那张三种写法的对比表想表达什么？

它只回答一个后端常见需求：**怎么准确判断「调用方有没有在这个对象上亲手传过键 `k`」？**

前两种写法各在一个边界上说谎：

1. `obj.k !== undefined`：如果对方真的传了 `{ a: undefined }`，它错判成「没传」（`false`）；查 `"toString"` 又错判成「有」（`true`，因为每个普通对象都会从内置原型继承 `toString` 方法）。
2. `"k" in obj`：能分清 `{ a: undefined }`，但仍会沿原型链往上查——拿用户输入当键名查 `{}` 时，`"toString" in {}` 返回 `true`，把内置方法当成了用户传的字段。
3. 只有 `Object.hasOwn(obj, "k")` 同时避开这两个坑：只看对象自己身上有没有这个键，不看值是不是 `undefined`，也不爬原型链。

### 什么是原型链？

类比 Java：写一个空类 `class Empty {}`，`new Empty().toString()` 照样能调通，因为所有类默认继承 `java.lang.Object`。

JS 的 `{}` 完全一样——哪怕你写一个空的 `const obj = {}`，`obj.toString()` 也能跑出 `"[object Object]"`：

```text
const obj = {}  ──（自己身上一个键都没有）──→ 内置 Object 根原型（自带 toString 等方法）
```

JS 找属性时，自己身上没有就顺着背后这条继承链往上找——这条链就叫**原型链**（第 3 章 Part 5 展开）。所以：
- `"toString" in {}` 问的是「自己或上面继承的有没有 `"toString"`」→ `true`
- `Object.hasOwn({}, "toString")` 问的是「`{}` 自己身上有没有亲手写 `"toString"`」→ `false`

### JS 数组底层也是对象吗？

语法语义上**确实就是一种特殊对象**——键是字符串化的下标 `"0"`、`"1"`、`"2"`……（所以 `typeof [] === "object"`、`a[0] === a["0"]` 为 `true`、`Object.keys(["x", "y"])` 得到 `[ '0', '1' ]`、`a[-1]` 会去查 `"-1"` 这个键并返回 `undefined`）。

它和自己手写的 `{ 0: "x", 1: "y", length: 2 }` 有两点差别：

1. 数组多了一个会自动随下标更新的 `.length`，并且继承了数组专用方法（`push`、`slice` 等；`Array.isArray` 对普通 `{}` 返回 `false`）。
2. V8 引擎遇到正常连续下标的数组时，底层仍按连续内存优化；只有乱塞稀疏下标或额外属性时才会退化成普通字典。
