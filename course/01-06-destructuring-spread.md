# 第 1 章 Part 6 解构与展开

这一课属于[第 1 章 · 语法](README.md#第-1-章--语法)。解构（destructuring）和展开（spread）共用同一套符号 `{ ... }` / `[ ... ]`，但一个在**等号左边拆值**，一个在**等号右边组新值**，在 Pi 源码里每十行就能见到一次。

## 1 对象解构：按名字拆，冒号是重命名

```js
const msg = { role: "user", text: "hi", tokens: 12 };

const { role, text } = msg;               // role = "user", text = "hi"
const { role: sender, limit = 100 } = msg; // 重命名 + 默认值：sender = "user", limit = 100
const { tokens, ...rest } = msg;          // rest = { role: "user", text: "hi" }
```

三个最容易看错的细节：

1. **冒号左边是原属性名，右边是本地新变量名，不要当成类型声明！** 写了 `const { role: sender } = msg;` 之后，作用域里只有变量 **`sender`**，并没有 `role`。
   > **引子 · 第 4 章** TypeScript 的类型标注只能写在整个解构花括号外面：`const { role: sender }: { role: string } = msg;`。
2. **默认值只在该属性严格等于 `undefined` 时触发。** 如果 `msg` 里写了 `{ limit: null }`，`limit` 拿到 `null` 不会回退到 `100`。
3. **函数参数直接解构要防调用方不传参：**
   ```js
   function printMsg({ role, text = "" } = {}) {
   	console.log(role, text);
   }
   ```
   如果不写末尾的 `= {}`，别人直接调用 `printMsg()` 会立刻抛 `TypeError: Cannot destructure property 'role' of 'undefined' as it is undefined.`。

## 2 数组解构：按位置拆

```js
const list = ["a", "b", "c", "d"];

const [first, , third] = list;   // 逗号跳项：first = "a", third = "c"
const [head, ...tail] = list;    // 剩余元素：head = "a", tail = ["b", "c", "d"]

let x = 1, y = 2;
[x, y] = [y, x];                 // 原地交换：x = 2, y = 1
```

和对象解构组合就是 Part 3 见过的 `for (const [index, msg] of messages.entries())`。

## 3 展开运算符 `...`：复制与覆盖

写在等号右边（或函数实参里），把对象或数组里的内容平铺开：

```js
const msg = { role: "user", text: "hi" };

const copy1 = { ...msg, role: "assistant" }; // role = "assistant"（后面的覆盖前面的）
const copy2 = { role: "assistant", ...msg }; // role = "user"！（...msg 写在后面，把前面的盖掉了）

const next = [...history, copy1];            // 造一个末尾追加了新消息的新数组
```

- **覆盖顺序严格从左到右**，同名字段以最后出现的为准。
- **只浅拷贝第一层**：`{ ...obj }` 和 `[...arr]` 不会深拷贝嵌套在里面的子对象或子数组。

> **引子 · 第 3 章 Part 1** 浅拷贝之后改内层嵌套字段为什么会影响原对象，第 3 章 Part 1 专门用内存图讲。

## 4 验证判断

不运行代码，直接答出结果：

1. 下面两行跑完后，访问 `sender`、`count` 和 `role` 分别得到什么（还是报错）？
```js
const msg = { role: "user", count: null };
const { role: sender, count = 0 } = msg;
```
2. `const a = { role: "user", text: "hi" }; const b = { role: "assistant", ...a };` — `b.role` 是什么？为什么？
3. 已知 `function show({ role }) { console.log(role); }`，直接调用 `show()` 会怎样？给形参末尾补上什么能防止报错？

### 答案

1. `sender` 是 `"user"`，`count` 是 `null`（默认值只在 `undefined` 时触发），访问 `role` 会抛 `ReferenceError: role is not defined`（`role:` 只是要拆的属性名，创建的本地变量叫 `sender`）。
2. `"user"`，因为 `...a` 写在后面，覆盖了前面的 `role: "assistant"`。
3. 立刻抛 `TypeError: Cannot destructure property 'role' of 'undefined' as it is undefined.`；在形参末尾补上默认空对象：`function show({ role } = {})`。
