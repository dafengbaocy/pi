// 1.1.1 例子：语法错误藏在从未被调用的函数里。
// 运行：node course/examples/01-01-parse/error-in-function.mjs

console.log("1 第一行");

function neverCalled() {
	let x = ;
}

console.log("2 第二行");
