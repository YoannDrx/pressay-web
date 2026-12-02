import assert from "node:assert/strict";
import test from "node:test";
import { stagingCheckoutEnabled } from "../lib/commercial-deployment.ts";

test("test checkout requires the isolated staging deployment", () => {
  const stage: NodeJS.ProcessEnv = {
    NODE_ENV: "production",
    PRESSAY_TEST_CHECKOUT_ENABLED: "true",
    PRESSAY_WEB_ENVIRONMENT: "staging",
    VERCEL: "1",
    VERCEL_TARGET_ENV: "staging",
    VERCEL_PROJECT_ID: "prj_0FmTMhNi5iA1hsLynK6Bh6mOJmvk",
    PRESSAY_WEB_CANONICAL_ORIGIN: "https://staging.press-say.app",
    PRESSAY_API_URL: "https://api-staging.press-say.app/v1",
  };
  assert.equal(stagingCheckoutEnabled(stage), true);
  for (const override of [
    { VERCEL_TARGET_ENV: "production" },
    { VERCEL_TARGET_ENV: "preview" },
    { PRESSAY_API_URL: "https://api.press-say.app/v1" },
    { PRESSAY_WEB_CANONICAL_ORIGIN: "https://press-say.app" },
    { PRESSAY_TEST_CHECKOUT_ENABLED: "false" },
    { VERCEL_PROJECT_ID: "prj_other" },
  ]) assert.equal(stagingCheckoutEnabled({ ...stage, ...override }), false);
});
