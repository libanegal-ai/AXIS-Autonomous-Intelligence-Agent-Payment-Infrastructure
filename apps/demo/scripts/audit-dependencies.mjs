import { readFileSync } from "node:fs";

const reportPath = process.argv[2] ?? "npm-audit.json";
const report = JSON.parse(readFileSync(reportPath, "utf8"));

// Zod 3 remains pinned by an upstream Reown wallet package. The advisory is
// fixed only in Zod 4.6.6+, and forcing Zod 4 currently breaks that consumer.
// Keep this exception explicit; fail on every other high/critical advisory.
const acceptedUpstreamAdvisories = new Set(["GHSA-mrhx-c7xc-m3w5"]);
const failures = [];
const accepted = new Set();

for (const [packageName, vulnerability] of Object.entries(report.vulnerabilities ?? {})) {
  for (const advisory of vulnerability.via ?? []) {
    if (!advisory || typeof advisory !== "object") continue;
    const id = typeof advisory.url === "string" ? advisory.url.split("/").at(-1) : "";
    if (advisory.severity === "critical" || (advisory.severity === "high" && !acceptedUpstreamAdvisories.has(id))) {
      failures.push({ packageName, id, severity: advisory.severity, title: advisory.title });
    } else if (advisory.severity === "high" && acceptedUpstreamAdvisories.has(id)) {
      accepted.add(id);
    }
  }
}

if (failures.length > 0) {
  console.error("Unapproved high/critical dependency advisories:", JSON.stringify(failures, null, 2));
  process.exitCode = 1;
} else {
  console.log("No unapproved high/critical dependency advisories.");
  for (const id of accepted) console.warn(`Accepted upstream advisory requiring a breaking upstream Zod upgrade: ${id}`);
}
