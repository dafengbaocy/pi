# 第 1 章 Part 8 综合验收：读懂一段真实的 Pi 代码

这一课属于[第 1 章 · 语法](README.md#第-1-章--语法)。拿第 1 章学过的语法直接去读 Pi 仓库里的真实代码：[13-chat.ts 第 31 到 45 行](../packages/durable/test/examples/13-chat.ts#L31-L45)。这 15 行里没有一条 TypeScript 类型标注，全是纯 JS 语法。

## 1 要读的 15 行源码

```ts
const capital = await root.submit({ type: "input", content: "Capital of France?" }, context);
const answered = await capital.wait(context);
if (answered.status === "done" && answered.type === "input") {
	const entry = await root.commit((tx) => tx.entry(AssistantEntry, answered.answer), context);
	const reply = entry?.model?.[0];
	console.log("answer:", reply?.role === "assistant" ? reply.content : reply);
}

const transcript = await root.entries({}, 10, undefined, context);
console.log(
	"transcript:",
	[...transcript.items].reverse().map((entry) => entry.kind),
);
await harness.close(context);
```

老师已在本机跑通这份例子，实际输出：

```text
answer: [ { type: 'text', text: 'Paris.' } ]
transcript: [ 'pi.user', 'pi.system', 'pi.assistant' ]
```

> **引子 · 第 3 章 Part 8** 这里出现的 `await` 用来等待异步操作拿到结果，第 3 章讲 Promise 与 `await` 时拆开。这节课只管读它左边的赋值和右边表达式的结构。

## 2 第 1 章语法在这里怎样配合

- **第 31、40 行（对象字面量 + `undefined` 占位）**：`{ type: "input", ... }` 和 `{}` 都是直接构造配置对象；第 40 行第 3 个参数显式传 `undefined`，用来跳过这个位置、让第 4 个参数 `context` 对上位置。
- **第 33 行（`===` 与 `&&`）**：先比对 `status` 和 `type` 两个字符串，都成立才进分支。
- **第 34 行（箭头函数当回调）**：`(tx) => tx.entry(...)` 把一个匿名单表达式函数传给 `root.commit`，不用写 `return` 就会把 `tx.entry(...)` 的返回值交回去。
- **第 35–36 行（链式 `?.`、`?.[0]` 与三元表达式 `? :`）**：`entry?.model?.[0]` 连着防三层空值——`entry` 是 `undefined`/`null`、`entry.model` 是 `undefined`/`null` 时都直接停下返回 `undefined`；`?.[0]` 是对数组做可选下标读取。第 36 行的 `条件 ? A : B` 根据 `reply?.role === "assistant"` 决定打印 `reply.content` 还是 `reply`。
- **第 43 行（展开浅拷贝 + 数组方法链）**：`[...transcript.items]` 先把数组复制一份再调 `.reverse()`，最后 `.map((entry) => entry.kind)` 抽成条目类型名数组。

## 3 综合验收题

看着上面这 15 行源码回答四题（第 4 题要自己动脑补出理由）：

1. 第 35 行 `const reply = entry?.model?.[0];`：如果 `entry.model` 是空数组 `[]`，会报错吗？`reply` 的值是什么？
2. 第 40 行 `root.entries({}, 10, undefined, context)`：为什么第 3 个参数传 `undefined` 而不传 `null` 或干脆不写？
3. 第 43 行 `[...transcript.items].reverse().map((entry) => entry.kind)`：为什么要先套一层 `[...transcript.items]` 再 `.reverse()`，不直接写 `transcript.items.reverse()`？
4. 看上面的实际输出 `transcript: [ 'pi.user', 'pi.system', 'pi.assistant' ]`，为什么第 43 行明明调用了 `.reverse()`，输出还是按时间正序从 `user` 到 `assistant`？反推 `transcript.items` 原来在列表里的排列顺序是什么？

### 答案

1. 不会报错，`reply` 是 `undefined`。
2. 占位让第 4 个参数 `context` 对上位置；同时传 `undefined` 能触发第 3 个参数的默认值（如果有），传 `null` 则会覆盖掉默认参数。
3. `transcript.items` 本身就是数组，套一层 `[...transcript.items]` 是为了**浅拷贝出新数组**。因为 `.reverse()` 和 `.sort()` 一样会**原地修改**原数组，直接调用会把 `transcript.items` 顺序翻乱（现代 Node 也可以写 `.toReversed()`）。
4. 说明 `root.entries(...)` 返回的 `transcript.items` 原来是倒序（最新在前：`['pi.assistant', 'pi.system', 'pi.user']`），反转后才变成从早到晚的正序。

## 读者问答

### `[...transcript.items].reverse()` 是在把 `items` 转成数组吗？

`transcript.items` 本身就已经是数组了。用 `[...transcript.items]` 复制一层再调 `.reverse()`，原因是 JS 的 `.reverse()` 会**原地修改原数组**（跟 Part 5 的 `.sort()` 一样）。不复制直接反转，后面再读 `transcript.items` 时顺序就被改掉了。
