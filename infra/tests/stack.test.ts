import test from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import * as cdk from "aws-cdk-lib";
import { Template } from "aws-cdk-lib/assertions";
import { GitHubOidcRoleStack } from "@srmccray/platform-cdk";
import { CSP_FILE, MovieRankingStack, sitePolicy } from "../lib/movie-ranking-stack";

function synthTemplate(extraProps?: Partial<cdk.StackProps> & {
  hostedZoneId?: string;
  domainName?: string;
  hostedZoneName?: string;
  alertEmail?: string;
}): Template {
  const app = new cdk.App();
  const stack = new MovieRankingStack(app, "TestMovieRankingV2Stack", {
    ssmParameterPrefix: "/movie-ranking-v2/prod/",
    env: { account: "111122223333", region: "us-east-1" },
    ...extraProps,
  });
  return Template.fromStack(stack);
}

const template = synthTemplate();

test("Lambda uses ARM64 container image, 512 MB, live alias, ECR scan, 14-day logs, zero secrets", () => {
  template.hasResourceProperties("AWS::Lambda::Function", {
    PackageType: "Image",
    Architectures: ["arm64"],
    MemorySize: 512,
    Timeout: 15,
    TracingConfig: { Mode: "Active" },
  });
  template.hasResourceProperties("AWS::Lambda::Alias", {
    Name: "live",
  });
  template.hasResourceProperties("AWS::ECR::Repository", {
    ImageScanningConfiguration: { ScanOnPush: true },
  });
  const repos = template.findResources("AWS::ECR::Repository");
  const repoPolicy = JSON.stringify(
    Object.values(repos)[0]?.Properties?.RepositoryPolicyText ?? {},
  );
  assert.ok(repoPolicy.includes("lambda.amazonaws.com"));
  assert.ok(repoPolicy.includes("ecr:BatchGetImage"));
  template.hasResourceProperties("AWS::Logs::LogGroup", {
    RetentionInDays: 14,
  });

  const functions = template.findResources("AWS::Lambda::Function");
  const apiFn = Object.values(functions).find(
    (res) => res.Properties?.PackageType === "Image",
  );
  assert.ok(apiFn, "Expected container-image API Lambda function");
  const imageUriSerialized = JSON.stringify(apiFn.Properties?.Code?.ImageUri ?? "");
  assert.ok(
    imageUriSerialized.includes("ApiRepository"),
    "ApiFunction must reference dedicated ApiRepository ECR image",
  );
  assert.equal(
    imageUriSerialized.includes("container-assets"),
    false,
    "ApiFunction must not build redundant CDK bootstrap container assets",
  );
  const versions = template.findResources("AWS::Lambda::Version");
  assert.equal(Object.values(versions)[0]?.DeletionPolicy, "Retain");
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

test("S3 bucket is private and CloudFront configures SPA rewrite + uncached /api/*", () => {
  template.hasResourceProperties("AWS::S3::Bucket", {
    PublicAccessBlockConfiguration: {
      BlockPublicAcls: true,
      BlockPublicPolicy: true,
      IgnorePublicAcls: true,
      RestrictPublicBuckets: true,
    },
  });
  assert.equal(
    Object.keys(template.findResources("AWS::CloudFront::Function")).length,
    1,
  );

  const distributions = template.findResources("AWS::CloudFront::Distribution");
  const dist = Object.values(distributions)[0];
  assert.ok(dist, "Expected CloudFront distribution");
  const behaviors = dist.Properties?.DistributionConfig?.CacheBehaviors ?? [];
  for (const pattern of ["/api/*", "/healthz"]) {
    const behavior = behaviors.find(
      (b: { PathPattern?: string }) => b.PathPattern === pattern,
    );
    assert.ok(behavior, `Expected ${pattern} cache behavior`);
    assert.equal(
      behavior.CachePolicyId,
      "4135ea2d-6df8-44a3-9df3-4b5a84be39ad",
    );
  }
  template.hasResourceProperties("AWS::ApiGatewayV2::Route", {
    RouteKey: "GET /healthz",
  });
});

test("Custom domain provisions ACM certificate, CloudFront alias, and Route53 A/AAAA records", () => {
  const domainTemplate = synthTemplate({
    domainName: "movies.stephenmccray.com",
    hostedZoneName: "stephenmccray.com",
    hostedZoneId: "ZKW7VVP2HVBFL",
  });
  domainTemplate.hasResourceProperties("AWS::CertificateManager::Certificate", {
    DomainName: "movies.stephenmccray.com",
  });
  domainTemplate.hasResourceProperties("AWS::CloudFront::Distribution", {
    DistributionConfig: {
      Aliases: ["movies.stephenmccray.com"],
    },
  });
  domainTemplate.hasResourceProperties("AWS::Route53::RecordSet", {
    Name: "movies.stephenmccray.com.",
    Type: "A",
  });
  domainTemplate.hasResourceProperties("AWS::Route53::RecordSet", {
    Name: "movies.stephenmccray.com.",
    Type: "AAAA",
  });
});

test("GitHubOidcRoleStack scopes GitHub OIDC trust to srmccray/movie-ranking-v2", () => {
  const app = new cdk.App();
  const roleStack = new GitHubOidcRoleStack(app, "TestOidcRoles", {
    serviceName: "movie-ranking-v2",
    githubRepo: "srmccray/movie-ranking-v2",
    stackNamePrefix: "MovieRankingV2Stack",
    ssmParameterPrefix: "movie-ranking-v2/prod",
    env: { account: "111122223333", region: "us-east-1" },
  });
  const roleTemplate = Template.fromStack(roleStack);
  const roles = roleTemplate.findResources("AWS::IAM::Role");
  assert.equal(Object.keys(roles).length, 2);
  const serialized = JSON.stringify(roles);
  assert.ok(serialized.includes("repo:srmccray/movie-ranking-v2:*"));

  const requiredActions = [
    "cloudformation:DescribeStacks",
    "ssm:GetParameter",
    "ssm:GetParametersByPath",
    "lambda:UpdateFunctionCode",
    "lambda:GetFunction",
    "lambda:GetFunctionConfiguration",
    "lambda:PublishVersion",
    "lambda:UpdateAlias",
    "lambda:CreateAlias",
    "lambda:GetAlias",
    "cloudfront:CreateInvalidation",
    "ecr:GetAuthorizationToken",
    "ecr:BatchCheckLayerAvailability",
    "ecr:CompleteLayerUpload",
    "ecr:InitiateLayerUpload",
    "ecr:PutImage",
    "ecr:UploadLayerPart",
    "ecr:BatchGetImage",
    "ecr:GetDownloadUrlForLayer",
    "ecr:GetRepositoryPolicy",
    "ecr:SetRepositoryPolicy",
    "s3:ListBucket",
    "s3:GetObject",
    "s3:PutObject",
    "s3:DeleteObject",
    "sts:AssumeRole",
  ];
  assert.ok(requiredActions.length >= 20);
  const policies = roleTemplate.findResources("AWS::IAM::Policy");
  const deployPolicyText = JSON.stringify(
    Object.values(policies).filter((p) =>
      JSON.stringify(p.Properties?.Roles ?? []).includes("GitHubActionsDeployRole"),
    ),
  );
  for (const action of requiredActions) {
    assert.ok(
      deployPolicyText.includes(`"${action}"`),
      `GitHubActionsDeployRole must grant REQUIRED_DEPLOY_ACTION ${action}`,
    );
  }
  const allPoliciesText = JSON.stringify(policies);
  assert.equal(allPoliciesText.includes(":policy/*"), false);
  assert.equal(allPoliciesText.includes(":role/cdk-*"), false);

  const scopedStack = new GitHubOidcRoleStack(new cdk.App(), "ScopedOidcRoles", {
    serviceName: "movie-ranking-v2",
    githubRepo: "srmccray/movie-ranking-v2",
    stackNamePrefix: "MovieRankingV2Stack",
    ssmParameterPrefix: "movie-ranking-v2/prod",
    bucketNamePattern: "custom-site-bucket",
    distributionId: "EDIST123",
    env: { account: "111122223333", region: "us-east-1" },
  });
  const scopedText = JSON.stringify(Template.fromStack(scopedStack).findResources("AWS::IAM::Policy"));
  assert.ok(scopedText.includes("arn:aws:s3:::custom-site-bucket"));
  assert.ok(scopedText.includes("arn:aws:cloudfront::111122223333:distribution/EDIST123"));
});

test("ApiMonitoring adds an alarms topic and four alarms, with email only when alertEmail is set", () => {
  template.hasResourceProperties("AWS::SNS::Topic", { TopicName: "movie-ranking-v2-alarms" });
  template.resourceCountIs("AWS::SNS::Topic", 1);
  template.resourceCountIs("AWS::SNS::TopicPolicy", 1);
  template.resourceCountIs("AWS::CloudWatch::Alarm", 4);
  const alarmNames = Object.values(template.findResources("AWS::CloudWatch::Alarm"))
    .map((r) => r.Properties?.AlarmName as string)
    .sort();
  assert.deepEqual(alarmNames, [
    "movie-ranking-v2-api-5xx",
    "movie-ranking-v2-lambda-duration-p95",
    "movie-ranking-v2-lambda-errors",
    "movie-ranking-v2-lambda-throttles",
  ]);
  for (const alarm of Object.values(template.findResources("AWS::CloudWatch::Alarm"))) {
    assert.equal(alarm.Properties?.TreatMissingData, "notBreaching");
  }
  template.resourceCountIs("AWS::SNS::Subscription", 0);

  const withEmail = synthTemplate({ alertEmail: "alerts@example.invalid" });
  withEmail.hasResourceProperties("AWS::SNS::Subscription", {
    Protocol: "email",
    Endpoint: "alerts@example.invalid",
  });
});

test("ALERT_EMAIL from the reusable deploy adds exactly one email subscription", () => {
  const previous = process.env.ALERT_EMAIL;
  try {
    process.env.ALERT_EMAIL = " ops@example.invalid ";
    const withEnv = synthTemplate();
    withEnv.resourceCountIs("AWS::SNS::Subscription", 1);
    withEnv.hasResourceProperties("AWS::SNS::Subscription", {
      Protocol: "email",
      Endpoint: "ops@example.invalid",
    });
    // Explicit props still win over the environment.
    synthTemplate({ alertEmail: "props@example.invalid" }).hasResourceProperties("AWS::SNS::Subscription", {
      Endpoint: "props@example.invalid",
    });
    process.env.ALERT_EMAIL = "   ";
    synthTemplate().resourceCountIs("AWS::SNS::Subscription", 0);
  } finally {
    if (previous === undefined) delete process.env.ALERT_EMAIL;
    else process.env.ALERT_EMAIL = previous;
  }
});

test("every CloudFront behavior attaches csp.json and security response headers (US-0164)", () => {
  const policy = JSON.parse(fs.readFileSync(CSP_FILE, "utf8")) as {
    reportOnly: boolean;
    directives: Record<string, string[]>;
  };
  const policies = Object.values(template.findResources("AWS::CloudFront::ResponseHeadersPolicy"));
  assert.equal(policies.length, 1);

  const config = policies[0].Properties.ResponseHeadersPolicyConfig;
  const header = sitePolicy().header;
  assert.match(header, /https:\/\/image\.tmdb\.org/);
  assert.deepEqual(
    header.split("; ").map((d) => d.split(" ")[0]),
    Object.keys(policy.directives),
  );

  const security = config.SecurityHeadersConfig;
  assert.equal(security.ContentSecurityPolicy.ContentSecurityPolicy, header);
  assert.equal(security.StrictTransportSecurity.AccessControlMaxAgeSec, 31536000);
  assert.equal(security.FrameOptions.FrameOption, "DENY");
  assert.equal(security.ReferrerPolicy.ReferrerPolicy, "strict-origin-when-cross-origin");
  assert.equal(security.ContentTypeOptions.Override, true);

  const dist = Object.values(template.findResources("AWS::CloudFront::Distribution"))[0];
  const dc = dist.Properties.DistributionConfig;
  for (const behavior of [dc.DefaultCacheBehavior, ...dc.CacheBehaviors]) {
    assert.ok(
      behavior.ResponseHeadersPolicyId,
      `${behavior.PathPattern ?? "default"} attaches ResponseHeadersPolicyId`,
    );
  }
});
