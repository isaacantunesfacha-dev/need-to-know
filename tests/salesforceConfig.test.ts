import assert from "node:assert/strict";
import test from "node:test";
import { createRestSoqlRunner } from "../src/adapters/salesforceAccessPort.ts";
import { createTaskWriter } from "../src/adapters/salesforceApproval.ts";
import { resolveSalesforceConfig } from "../src/adapters/salesforceConfig.ts";

const emptySoql = async () => [];

test("resolveSalesforceConfig rejects embedded URL credentials, bad protocols, and invalid versions", () => {
  assert.throws(() =>
    resolveSalesforceConfig({ instanceUrl: "https://user:pass@example.my.salesforce.com", accessToken: "t" }),
  );
  assert.throws(() =>
    resolveSalesforceConfig({ instanceUrl: "http://example.my.salesforce.com", accessToken: "t" }),
  );
  assert.throws(() =>
    resolveSalesforceConfig({ instanceUrl: "https://evil.example.com", accessToken: "t" }),
  );
  assert.throws(() =>
    resolveSalesforceConfig({ instanceUrl: "https://example.my.salesforce.com", accessToken: "" }),
  );
  assert.throws(() =>
    resolveSalesforceConfig({ instanceUrl: "https://example.my.salesforce.com", accessToken: "t", apiVersion: "v68" }),
  );

  const resolved = resolveSalesforceConfig({
    instanceUrl: "https://example.my.salesforce.com/extra/path",
    accessToken: "t",
    apiVersion: "62.0",
  });
  assert.equal(resolved.origin, "https://example.my.salesforce.com");
  assert.equal(resolved.apiVersion, "62.0");
});

test("reader and writer enforce identical SalesforceConfig validation", () => {
  const invalid = { instanceUrl: "https://user:pass@example.my.salesforce.com", accessToken: "t" };
  assert.throws(() => createRestSoqlRunner(invalid));
  assert.throws(() => createTaskWriter(emptySoql, invalid));
});
