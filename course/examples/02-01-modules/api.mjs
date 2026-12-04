import { writeAudit } from "./audit.mjs";
import { nextId } from "./sequence.mjs";

console.log("request", nextId());
writeAudit();
console.log("request", nextId());
