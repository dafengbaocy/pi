# 第 1 章 Part 4 函数

这一课属于[第 1 章 · 语法](README.md#第-1-章--语法)。跳过函数体和 `return` 的通用概念，只讲 JS 在函数写法、参数传递和箭头函数返回值上跟 Java / Go / Python 不同的规则。

## 1 函数是一等值：三种写法

在 JS 里，函数本身就是一个可以放进变量、当参数传、当返回值抛的值。常见写法三种：

```js
// 1. 函数声明：整体提升，可以在定义行之前调用
function add(a, b) {
	return a + b;
}

// 2. 函数表达式：跟着 const 走，先定义后调用
const mul = function (a, b) {
	return a * b;
};

// 3. 箭头函数：省略 function，单表达式可省略 {} 和 return
const sub = (a, b) => a - b;
```

两个实战细节：

- **只有一个参数时，箭头函数可以省掉参数括号：** `x => x + 1`；零个或多个参数必须写括号 `() => 42`、`(a, b) => a + b`。
- **单表达式想直接返回对象字面量，必须用小括号包起来！** 不加括号，`{` 会被当成函数体代码块：

```js
const ok = () => ({ role: "user" }); // 返回 { role: "user" }
const bad = () => { a: 1 };          // 把 a: 当成了标签语句，静默返回 undefined！
```

> **引子 · 第 3 章 Part 4** `function` 和箭头函数在 `this` 指向上的区别是 JS 核心规则之一，第 3 章 Part 4 展开。

## 2 参数规则：不检查个数

JS 调用函数时不核对实参数量，多的直接忽略，少的自动填成 `undefined`：

```js
function greet(name, title) {
	return `${title ?? "同学"} ${name}`;
}
greet("Alice");           // title 为 undefined → "同学 Alice"
greet("Alice", "架构师", "多余参数"); // 多出的第三个参数被忽略
```

两条高频语法：

1. **默认参数只在实参为 `undefined` 时生效。**
   ```js
   function connect(timeout = 5000) {
   	return timeout;
   }
   connect();          // 5000（没传等价于传 undefined）
   connect(undefined); // 5000
   connect(null);      // null！（null 不会触发默认参数，和 ?? 不同）
   connect(0);         // 0
   ```
2. **剩余参数 `...rest` 把多出来的实参收成一个真数组**（只能放在最后一个形参位置）：
   ```js
   function log(level, ...parts) {
   	// log("INFO", "req", 200) → level = "INFO", parts = ["req", 200]
   }
   ```
3. **没有 `return` 语句（或只写 `return;`）的函数固定返回 `undefined`。**

## 3 把函数当值传递

因为函数是值，写回调时传的是**函数本身**（`fn`），不要加括号（`fn()` 是立刻执行并把返回值传过去）：

```js
function runTwice(fn) {
	fn();
	fn();
}

const ping = () => console.log("ping");
runTwice(ping);   // 传入函数本身：打印两次 ping
// runTwice(ping()) ← 错误：先执行 ping() 拿到 undefined，再把 undefined 传给 runTwice 报错
```

> **引子 · 第 1 章 Part 5** 下一节的数组 `map`、`filter`、`find` 就是把箭头函数当成回调传给数组方法。

> **引子 · 第 3 章 Part 3** 函数可以读取并记住它定义时所在外层函数的变量，这叫闭包，第 3 章 Part 3 专门讲。

## 4 验证判断

不运行代码，直接答出结果或指出错在哪：

1. 下面两行各自返回什么？
```js
const f1 = () => ({ ok: true });
const f2 = () => { ok: true };
```
2. 已知 `function retry(times = 3) { return times; }`，分别说出 `retry()`、`retry(undefined)`、`retry(null)`、`retry(0)` 的返回值。
3. 下面这行代码为什么跑不通、报什么错？改哪两个字符就对了？
```js
const sayHi = () => console.log("hi");
setTimeout(sayHi(), 100);
```

### 答案

1. `f1()` 返回 `{ ok: true }`；`f2()` 返回 `undefined`（`{` 被当成函数体，里面的 `ok:` 被解析成标签语句）。
2. `3`、`3`、`null`、`0`（默认参数只在实参为 `undefined` 时触发）。
3. 错在把 `sayHi()` 立刻调用了，先打印 `"hi"` 后把返回值 `undefined` 传给 `setTimeout`，导致 `TypeError [ERR_INVALID_ARG_TYPE]`；删掉 `sayHi` 后面的 `()`，改成 `setTimeout(sayHi, 100);`。

## 读者问答

### JS 的函数没有返回值类型声明吗？

**对，纯 JavaScript 里参数和返回值都不写类型声明。**

不像 Java 的 `int add(int a, int b)` 或 Go 的 `func add(a int, b int) int`，JS 函数头只写参数名（如 `function add(a, b)`）；不同 `if` 分支甚至可以返回完全不同类型的值，不写 `return` 时统一返回 `undefined`。

需要给参数和返回值加类型约束（例如 `function add(a: number, b: number): number` 或 `: void`），那是 **TypeScript** 在编译期干的事，第 4 章会专门讲。
