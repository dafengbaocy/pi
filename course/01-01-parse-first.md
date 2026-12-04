# 第 2 章 Part 1 先解析再执行

这一课属于[第 2 章 · 运行机制](README.md#第-2-章--运行机制)。

你在文件末尾写错一个括号，为什么第一行的输出也不见了？

学完这一课，你能判断一个程序出问题时，是整份文件都没执行，还是执行到某一行才停。这个判断决定了你在 Pi 里看到一条报错时，该去找写错的那一行，还是该去找运行时状态。

## 1 先猜，再运行

三个文件都是四行，差别只在最后一行。[ok.mjs](examples/01-01-parse/ok.mjs) 是好的，[syntax-end.mjs](examples/01-01-parse/syntax-end.mjs) 末尾少写了一个值，[runtime-end.mjs](examples/01-01-parse/runtime-end.mjs) 末尾调用了一个不存在的函数。

```js
// ok.mjs
console.log("1 第一行");
console.log("2 第二行");
console.log("3 第三行");
console.log("4 第四行");
```

```js
// syntax-end.mjs
console.log("1 第一行");
console.log("2 第二行");
console.log("3 第三行");
let broken = ;
```

```js
// runtime-end.mjs
console.log("1 第一行");
console.log("2 第二行");
console.log("3 第三行");
undefinedFunction();
```

先猜：后两个各会打印几行？然后运行：

```sh
node course/examples/01-01-parse/ok.mjs
node course/examples/01-01-parse/syntax-end.mjs
node course/examples/01-01-parse/runtime-end.mjs
```

```text
1 第一行
2 第二行
3 第三行
4 第四行
```

```text
file:///d:/dev/pi/course/examples/01-01-parse/syntax-end.mjs:8
let broken = ;
             ^

SyntaxError: Unexpected token ';'
```

```text
1 第一行
2 第二行
3 第三行
file:///d:/dev/pi/course/examples/01-01-parse/runtime-end.mjs:8
undefinedFunction();
^
```

`let broken = ;` 那一行在最后，第 1、2、3 行都在它前面。可是前三个输出一个都没有。`undefinedFunction()` 也在最后，前三行却都打印了。

## 2 两种错误，两条时间线

区别在于 V8 拿到源码后先做哪一步。

```text
        源码文件
           │
           ▼
    ┌─────────────┐
    │  解析整份文件  │  ← 语法错误在这里被发现，程序还没开始跑
    └─────────────┘
           │ 通过，得到语法树
           ▼
    ┌─────────────┐
    │  逐行执行     │  ← 运行期错误在这里被发现，之前已经执行过
    └─────────────┘
```

- **语法错误**（`SyntaxError`）：源码不符合 JavaScript 的语法。V8 必须先把整份文件读完、建成语法树，才知道每一行是什么意思。所以只要有一处语法错误，就一行都不执行。`let broken = ;` 里的 `=` 后面缺一个值，解析到第 4 行时失败，但前 3 行早已被读过，只是还没轮到执行。
- **运行期错误**：语法没问题，程序正常开始跑，跑到某一行才发现那个值不存在。`undefinedFunction()` 语法上完全合法（调用一个函数），所以解析通过，前 3 行执行完，第 4 行抛 `ReferenceError`。

C++ 里也是先编译整份翻译单元再执行，但编译期报错通常只影响所在的编译单元，其他 `.cpp` 照常编译。JS 这里是「一个文件一个单元」，一个文件解析失败，这个文件就不存在。

判断口诀：看到 `SyntaxError`，说明程序一行都没跑；看到 `ReferenceError`、`TypeError` 之类，说明程序跑到了那一行。

## 3 语法错误藏得再深也会被拦下

如果语法错误写在一个从未被调用的函数里呢？[error-in-function.mjs](examples/01-01-parse/error-in-function.mjs)：

```js
console.log("1 第一行");

function neverCalled() {
	let x = ;
}

console.log("2 第二行");
```

`neverCalled()` 从头到尾没人调用。猜一下会打印什么，再运行：

```sh
node course/examples/01-01-parse/error-in-function.mjs
```

```text
file:///d:/dev/pi/course/examples/01-01-parse/error-in-function.mjs:7
	let x = ;
	        ^

SyntaxError: Unexpected token ';'
```

一行都没有。解析要读完整份文件，函数体也在文件里，所以这个错误照样被发现。这条规则在调试时很省时间：不管错误藏在多冷门的分支里，`SyntaxError` 都会在启动时跳出来，不会等到你走到那条路才爆。

## 4 只解析不执行

既然解析和执行是两步，就能只做第一步。`node --check` 只解析文件，不执行：

```sh
node --check course/examples/01-01-parse/syntax-end.mjs
```

```text
d:\dev\pi\course\examples\01-01-parse\syntax-end.mjs:8
let broken = ;
             ^

SyntaxError: Unexpected token ';'
```

退出码：有语法错误是 1，没有错误是 0。所以脚本里可以用它批量检查一批文件，而不用担心文件里的代码被执行。打开一个来源不明的 `.mjs` 之前，先 `--check` 一遍。

## 5 重复声明也算语法错误

不是所有语法错误都长得像少了个括号。有些代码每一行单独看都合法，合在一起却在解析期就被拒：

```js
console.log("1 第一行");
let id = 1;
let id = 2;
console.log("2 第二行");
```

```text
SyntaxError: Identifier 'id' has already been declared
```

`let id` 写两次，解析器在建语法树时就要给每个名字分配位置，所以这里直接报错，一行都不执行。这类错误叫**早期错误**：语法上写得出来，但语言规则禁止。它和缺括号是同一类，都在解析期被发现。

## 6 导入方也会被拦住

一个文件导入另一个文件时，被导入的文件要先解析。用命令直接试：

```sh
node --input-type=module -e 'import("./course/examples/01-01-parse/error-in-function.mjs").then(()=>console.log("导入成功"),e=>console.log("导入失败:",e.constructor.name,"-",e.message)); console.log("导入方第一行照常执行");'
```

```text
导入方第一行照常执行
导入失败: SyntaxError - Unexpected token ';'
```

导入方自己的第一行执行了，因为它先解析通过、开始执行，然后才去加载对方。对方的解析失败变成一个 `SyntaxError` 交给导入方，可以被 `catch` 住。

这里有一处值得留意：对方解析失败是**可以捕获的**，所以一个模块坏了，导入方可以选择降级运行，而不是整个进程崩溃。1.2 节会专门看模块图的加载顺序。

## 7 Pi 里为什么要分清这两类

Pi 里有两个地方正好靠这个区分来决定怎么办。

**一、codemode 执行模型写的 JavaScript。** 模型交来一段代码，Pi 先解析再执行，然后把结果交回模型。[sandbox.test.ts:257-265](../packages/codemode/test/sandbox.test.ts#L257-L265) 断言了两类错误：

```ts
const result = await sandbox.execute("const a = 1;\nconst b = ;\nreturn a");
expect(result.error.name).toBe("SyntaxError");
```

```ts
const result = await sandbox.execute("const a = 1;\nthrow new TypeError('boom ' + a)");
expect(result.error).toMatchObject({ kind: "script", name: "TypeError", message: "boom 1" });
```

第一段代码里 `const b = ;` 是语法错误，`return a` 根本没机会执行，模型收不到任何值。第二段能执行到 `throw` 那一行，此时 `a` 已经是 1，所以错误信息里带着 `boom 1`。Pi 把这两类都标成 `kind: "script"` 交回模型，但名字不同，模型据此知道该改语法还是改逻辑。

**二、加载扩展包时读 `package.json`。** [resource-loader.test.ts:175-184](../packages/coding-agent/test/resource-loader.test.ts#L175-L184) 写了一个只有 `{` 的 `package.json`：

```ts
writeFileSync(join(packageRoot, "package.json"), "{");
await expect(loader.reload()).rejects.toThrow(SyntaxError);
```

JSON 解析失败也是 `SyntaxError`。整个加载被拒绝，一个扩展包写坏了，Pi 启动时就报出来，而不是加载到一半才出问题。

```text
模型交来一段 JavaScript
        │
        ▼
   解析整份代码 ──失败──→ SyntaxError ──→ 模型：语法写错了
        │ 通过
        ▼
   逐行执行 ──────失败──→ TypeError / ReferenceError ──→ 模型：逻辑出错了
        │
        ▼
   结果交回模型
```

## 8 留给你的三个判断

下面三段代码，各会打印几行、报什么错？先写下答案，再验证。

第一段：

```js
console.log("A");
console.log("B";
console.log("C");
```

第二段：

```js
console.log("A");
if (false) {
	const x = ;
}
console.log("B");
```

第三段：

```js
console.log("A");
const total = 1 + ;
console.log("B");
```

<details>
<summary>验证后看答案</summary>

第一段：`SyntaxError`，一行都不打印。第 2 行 `console.log("B";` 少一个右括号。

第二段：`SyntaxError`，一行都不打印。`if (false)` 里的代码永远不会执行，但解析要读完整份文件，函数体里的语法错误和这里的分支一样会被发现。

第三段：`SyntaxError`，一行都不打印。`1 + ;` 缺右操作数。

三段都是 `SyntaxError`，所以都是零行输出。如果你按「`if (false)` 不会执行」推出第二段能打印 `A`，说明你还把执行当成了解析的一部分。记住：解析读的是每一行，不管那一行以后会不会跑。

</details>
