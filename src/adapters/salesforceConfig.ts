export interface SalesforceConfig {
  readonly instanceUrl: string;
  readonly accessToken: string;
  readonly apiVersion?: string;
  readonly fetchImpl?: typeof fetch;
}

export interface ResolvedSalesforceConfig {
  readonly origin: string;
  readonly accessToken: string;
  readonly apiVersion: string;
  readonly fetchImpl: typeof fetch;
}

/**
 * Validates and normalizes Salesforce REST configuration once so reader and
 * writer adapters enforce identical host, credential, and API version rules.
 */
export function resolveSalesforceConfig(config: SalesforceConfig): ResolvedSalesforceConfig {
  const base = new URL(config.instanceUrl);
  if (base.protocol !== "https:" || !base.hostname.endsWith(".salesforce.com")) {
    throw new Error("instanceUrl must be an https *.salesforce.com host");
  }
  if (base.username !== "" || base.password !== "") {
    throw new Error("instanceUrl must not carry credentials");
  }
  if (typeof config.accessToken !== "string" || config.accessToken.length === 0) {
    throw new Error("accessToken is required");
  }
  const apiVersion = config.apiVersion ?? "68.0";
  if (!/^\d{2}\.0$/.test(apiVersion)) throw new Error("invalid apiVersion");
  return {
    origin: base.origin,
    accessToken: config.accessToken,
    apiVersion,
    fetchImpl: config.fetchImpl ?? fetch,
  };
}
