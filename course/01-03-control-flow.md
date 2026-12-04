# 第 1 章 Part 3 控制流与逻辑运算

这一课属于[第 1 章 · 语法](README.md#第-1-章--语法)。跳过和其他语言通用的 `if`/`else`、`while`、`break`/`continue`，只讲 JS 在遍历、`switch` 和逻辑运算符返回值上的特有行为。

## 1 `for...of` 与 `for...in`：遍历值还是遍历键

JS 有两个长得像的 `for` 循环，用错一个就会拿到完全不同的东西：

| 写法 | 遍历什么 | 遍历数组 `["a", "b"]` 拿到 | 常见用法 |
|---|---|---|---|
| `for (const v of list)` | **元素值**（可迭代对象） | `"a"`、`"b"` | 遍历数组、`Set`、`Map`、字符串 |
| `for (const k in obj)` | **键名**（含继承来的可枚举键） | 字符串 `"0"`、`"1"` | 很少推荐；改用 `Object.keys` |

两点实操规则：

1. **遍历数组永远用 `for...of`（或下标循环 `for (let i = 0; ...)`）。** 如果既要下标又要值，用 `list.entries()`：
   ```js
   for (const [index, msg] of messages.entries()) {
   	console.log(index, msg.role);
   }
   ```
   不用 `for...in` 扫数组，因为拿到的是字符串 `"0"`、`"1"`，还可能把挂在原型或数组上的额外属性也扫出来。
2. **遍历普通对象配合 `Object.entries` / `Object.keys`：**
   ```js
   for (const [key, value] of Object.entries(obj)) {
   	// 只遍历 obj 自己身上的键值对
   }
   ```

## 2 `switch` 的两个细节

JS 的 `switch` 沿用 C/Java 风格：

- **默认穿透，别漏 `break` 或 `return`。** 判断条件用严格相等 `===`（`case 1:` 不会匹配 `"1"`）。
- **整个 `switch` 共用同一个块作用域。** 两个 `case` 里都写 `const x = ...` 会在解析阶段直接报 `SyntaxError: Identifier 'x' has already been declared`。解决方式是给 `case` 套一对大括号 `{ ... }`：

```js
switch (event.type) {
	case "text": {
		const content = event.delta;
		break;
	}
	case "tool": {
		const content = event.name;
		break;
	}
}
```

## 3 `&&`、`||`、`??`：返回的是「值」，不止是布尔

在 Java/Go 里 `&&` 和 `||` 永远产出 `true`/`false`。**在 JS（和 Python）里，它们返回决定结果的那一侧原值**——而且按短路规则求值，右边用不上就不会执行：

| 运算符 | 判定规则 | 返回谁 |
|---|---|---|
| `a && b` | `a` 为假值就停 | `a` 为假值返回 `a`，否则返回 `b` |
| `a \|\| b` | `a` 为真值就停 | `a` 为真值返回 `a`，否则返回 `b` |
| `a ?? b` | **只看 `a` 是不是 `null` 或 `undefined`** | 是 `null`/`undefined` 返回 `b`，否则返回 `a` |

`||` 和 `??` 的区别是后端默认值最常踩的坑：

```js
const timeout1 = 0 || 5000;  // 5000：0 是假值，被覆盖成 5000（bug！）
const timeout2 = 0 ?? 5000;  // 0：?? 只放过 null 和 undefined，保留 0
const label = "" ?? "匿名";   // ""：空字符串也被保留
```

所以：**给数字、布尔、字符串参数设默认值时用 `??`，不要用 `||`**。

三个运算符都有赋值简写，同样遵循短路规则（右边没触发就不赋值）：

```js
opts.retries ??= 3;  // 只有 opts.retries 是 null 或 undefined 时才赋 3
```

> **引子 · 第 3 章** `try / catch / finally` 和异步循环 `for await...of` 放到第 3 章 Part 6、Part 10；错误处理里 `throw` 后面能抛任意值，工程上统一 `throw new Error("...")`。

## 4 验证判断

不运行代码，直接答出结果或指出错在哪：

1. 说出下面五个表达式各自的结果：
   - `0 || 10`
   - `0 ?? 10`
   - `"" || "fallback"`
   - `"" ?? "fallback"`
   - `undefined ?? "fallback"`
2. 下面这段遍历想取数组元素并做加法，有哪两个问题？怎么改最干净？
```js
const nums = [10, 20];
for (const i in nums) {
	console.log(i + 1);
}
```
3. 下面这段 `switch` 跑不起来，直接报什么阶段、什么错？怎么改一行符号就能跑？
```js
switch (role) {
	case "user":
		const prefix = "U:";
		break;
	case "assistant":
		const prefix = "A:";
		break;
}
```

### 答案

1. `10`、`0`、`"fallback"`、`""`、`"fallback"`。`||` 看假值（`0` 和 `""` 都是假值），`??` 只看 `null` 和 `undefined`。
2. `for...in` 遍历的是键名而不是值，而且数组键名是字符串 `"0"`、`"1"`，导致 `i + 1` 打印出 `"01"` 和 `"11"`。把 `in` 改成 `of`（`for (const n of nums)`），就能拿到元素 `10`、`20` 并打印 `11`、`21`。
3. 解析阶段报错 `SyntaxError: Identifier 'prefix' has already been declared`，因为整个 `switch` 共用一个块作用域；给两个 `case` 体各套一层 `{ ... }` 即可。
