#!/usr/bin/env node
import * as cdk from "aws-cdk-lib";
import { MovieRankingOidcRoleStack } from "../lib/deploy-role";
import { MovieRankingStack } from "../lib/movie-ranking-stack";

const app = new cdk.App();
const rawStage = String(app.node.tryGetContext("stage") || "prod")
  .trim()
  .toLowerCase();
const stage = rawStage || "prod";
const isProd = stage === "prod";
const stackId = isProd ? "MovieRankingV2Stack" : `MovieRankingV2Stack-${stage}`;
const domainName =
  app.node.tryGetContext("domainName") ||
  process.env.DOMAIN_NAME ||
  (isProd ? "movies-2.stephenmccray.com" : `movies-2-${stage}.stephenmccray.com`);
const hostedZoneId =
  app.node.tryGetContext("hostedZoneId") ||
  process.env.HOSTED_ZONE_ID ||
  undefined;
const certificateArn =
  app.node.tryGetContext("certificateArn") ||
  process.env.ACM_CERTIFICATE_ARN ||
  undefined;
const ssmParameterPrefix = `/movie-ranking-v2/${stage}/`;
const env = {
  account: process.env.CDK_DEFAULT_ACCOUNT,
  region: process.env.CDK_DEFAULT_REGION ?? "us-east-1",
};

new MovieRankingStack(app, stackId, {
  stage,
  ssmParameterPrefix,
  domainName,
  hostedZoneName: "stephenmccray.com",
  hostedZoneId,
  certificateArn,
  env,
});

if (isProd) {
  new MovieRankingOidcRoleStack(app, "MovieRankingOidcRoleStack", {
    githubRepo: "srmccray/movie-ranking-v2",
    stackNamePrefix: "MovieRankingV2Stack",
    cleanSsmPrefix: "movie-ranking-v2/prod",
    env,
  });
}
