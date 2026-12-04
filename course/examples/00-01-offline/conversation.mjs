// 每次请求都带上完整历史：看三轮请求里，模型实际收到哪些消息。
// 运行：node course/examples/00-01-offline/conversation.mjs

let requestCount = 0;

function send(messages) {
	requestCount += 1;
	console.log(`\n第 ${requestCount} 次请求，共 ${messages.length} 条消息`);
	for (const message of messages) {
		console.log(`  ${message.role.padEnd(10)} ${message.text}`);
	}
}

const transcript = [{ role: "system", text: "You are Pi." }];

transcript.push({ role: "user", text: "这个仓库有哪些包？" });
send(transcript);

transcript.push({ role: "assistant", text: "我先读 README.md" });
transcript.push({ role: "toolResult", text: "packages/agent、packages/ai、packages/tui、packages/coding-agent" });
send(transcript);

transcript.push({ role: "assistant", text: "再读 packages/agent/package.json" });
transcript.push({ role: "toolResult", text: "name: @earendil-works/pi-agent-core" });
send(transcript);
