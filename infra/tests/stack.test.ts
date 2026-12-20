import test from "node:test";
import assert from "node:assert/strict";
import * as cdk from "aws-cdk-lib";
import { Template } from "aws-cdk-lib/assertions";
import { MovieRankingStack } from "../lib/movie-ranking-stack";

function synthTemplate(): Template {
  const app = new cdk.App();
  const stack = new MovieRankingStack(app, "TestMovieRankingV2Stack", {
    ssmParameterPrefix: "/movie-ranking-v2/prod/",
    env: { account: "111122223333", region: "us-east-1" },
  });
  return Template.fromStack(stack);
}

const template = synthTemplate();

test("Lambda uses ARM64 Python 3.13, 512 MB, 14-day logs, and zero secrets in env", () => {
  template.hasResourceProperties("AWS::Lambda::Function", {
    Runtime: "python3.13",
    Architectures: ["arm64"],
    MemorySize: 512,
    Timeout: 15,
    TracingConfig: { Mode: "Active" },
  });

  template.hasResourceProperties("AWS::Logs::LogGroup", {
    RetentionInDays: 14,
  });

  const functions = template.findResources("AWS::Lambda::Function");
  const apiFn = Object.values(functions).find(
    (res) => res.Properties?.Handler === "lambda_handler.handler",
  );
  assert.ok(apiFn, "Expected API Lambda function");
  const envVars = apiFn.Properties?.Environment?.Variables ?? {};
  assert.equal(envVars.APP_ENV, "production");
  assert.equal(envVars.SSM_PARAMETER_PREFIX, "/movie-ranking-v2/prod/");

  for (const forbidden of [
    "DATABASE_URL",
    "TMDB_API_KEY",
    "BFF_STATE_SIGNING_KEY",
    "IDENTITY_WEBHOOK_SECRET",
  ]) {
    assert.equal(
      Object.prototype.hasOwnProperty.call(envVars, forbidden),
      false,
      `Lambda env must not contain plaintext secret ${forbidden}`,
    );
  }
});

test("Zero VPC or NAT Gateway resources to stay under $2/month idle ceiling", () => {
  assert.equal(Object.keys(template.findResources("AWS::EC2::VPC")).length, 0);
  assert.equal(
    Object.keys(template.findResources("AWS::EC2::NatGateway")).length,
    0,
  );
});

test("S3 bucket is private and CloudFront routes /api/* with caching disabled", () => {
  template.hasResourceProperties("AWS::S3::Bucket", {
    PublicAccessBlockConfiguration: {
      BlockPublicAcls: true,
      BlockPublicPolicy: true,
      IgnorePublicAcls: true,
      RestrictPublicBuckets: true,
    },
  });

  const distributions = template.findResources("AWS::CloudFront::Distribution");
  const dist = Object.values(distributions)[0];
  assert.ok(dist, "Expected CloudFront distribution");
  const behaviors = dist.Properties?.DistributionConfig?.CacheBehaviors ?? [];
  const apiBehavior = behaviors.find(
    (b: { PathPattern?: string }) => b.PathPattern === "/api/*",
  );
  assert.ok(apiBehavior, "Expected /api/* cache behavior");
  assert.equal(
    apiBehavior.CachePolicyId,
    "4135ea2d-6df8-44a3-9df3-4b5a84be39ad", // Managed-CachingDisabled
  );
});
