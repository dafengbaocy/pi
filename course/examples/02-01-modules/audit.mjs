import { nextId } from "./sequence.mjs";

export function writeAudit() {
	console.log("audit", nextId());
}
