import * as fs from "node:fs";
import * as path from "node:path";
import * as cdk from "aws-cdk-lib";
import type * as apigwv2 from "aws-cdk-lib/aws-apigatewayv2";
import type * as cloudfront from "aws-cdk-lib/aws-cloudfront";
import type * as ecr from "aws-cdk-lib/aws-ecr";
import type * as lambda from "aws-cdk-lib/aws-lambda";
import * as logs from "aws-cdk-lib/aws-logs";
import type * as s3 from "aws-cdk-lib/aws-s3";
import {
  ApiMonitoring,
  createApiRepository,
  createContainerFunction,
  createEdgeRouting,
  createSiteBucket,
  emitStandardOutputs,
} from "@srmccray/platform-cdk";
import type { Construct } from "constructs";

const SERVICE_NAME = "movie-ranking-v2";

export const CSP_FILE = path.join(__dirname, "..", "csp.json");

/** Load `infra/csp.json` as a CloudFront ResponseHeadersPolicy header string. */
export function sitePolicy(file = CSP_FILE): {
  header: string;
  reportOnly: boolean;
} {
  const policy = JSON.parse(fs.readFileSync(file, "utf8")) as {
    reportOnly: boolean;
    directives: Record<string, string[]>;
  };
  const header = Object.entries(policy.directives)
    .map(([name, sources]) => [name, ...sources].join(" "))
    .join("; ");
  return { header, reportOnly: policy.reportOnly };
}

export interface MovieRankingStackProps extends cdk.StackProps {
  stage?: string;
  ssmParameterPrefix: string;
  imageTagOrDigest?: string;
  domainName?: string;
  hostedZoneName?: string;
  certificateArn?: string;
  hostedZoneId?: string;
  /** Optional alarm email; falls back to the `alertEmail` CDK context, then `ALERT_EMAIL` (set by the reusable deploy from `vars.ALERT_EMAIL`). No subscription when unset. */
  alertEmail?: string;
}

/**
 * Movie Ranking v2 application stack, composed from SHA-pinned
 * `@srmccray/platform-cdk` factories (ADR-0028). Construct ids, physical
 * names and output keys match the pre-extraction stack, so cutover is
 * zero-replacement.
 */
export class MovieRankingStack extends cdk.Stack {
  public readonly apiRepository: ecr.Repository;
  public readonly apiFunction: lambda.DockerImageFunction;
  public readonly liveAlias: lambda.Alias;
  public readonly httpApi: apigwv2.HttpApi;
  public readonly siteBucket: s3.Bucket;
  public readonly distribution: cloudfront.Distribution;

  constructor(scope: Construct, id: string, props: MovieRankingStackProps) {
    super(scope, id, props);

    const stage = (props.stage || "prod").trim().toLowerCase() || "prod";
    const imageTagOrDigest =
      (props.imageTagOrDigest || String(this.node.tryGetContext("imageTagOrDigest") || "latest")).trim() ||
      "latest";

    this.siteBucket = createSiteBucket(this);
    this.apiRepository = createApiRepository(this, {
      serviceName: SERVICE_NAME,
      stage,
      lambdaFunctionNamePattern: false,
    });

    const { fn, liveAlias } = createContainerFunction(this, {
      serviceName: SERVICE_NAME,
      stage,
      code: { kind: "ecr", repository: this.apiRepository, tagOrDigest: imageTagOrDigest },
      logging: { kind: "log-group", retention: logs.RetentionDays.TWO_WEEKS },
      timeout: cdk.Duration.seconds(15),
      retainVersions: true,
      environment: {
        APP_ENV: "production",
        SSM_PARAMETER_PREFIX: props.ssmParameterPrefix,
      },
      ssmParameterPrefix: props.ssmParameterPrefix,
      lambdaServicePullPattern: `${SERVICE_NAME}-api*`,
    });
    this.apiFunction = fn;
    this.liveAlias = liveAlias;

    const csp = sitePolicy();
    const edge = createEdgeRouting(this, {
      serviceName: SERVICE_NAME,
      stage,
      siteBucket: this.siteBucket,
      apiHandler: liveAlias,
      domainName: props.domainName,
      hostedZoneName: props.hostedZoneName,
      hostedZoneId: props.hostedZoneId,
      securityHeaders: {
        contentSecurityPolicy: csp.header,
        reportOnly: csp.reportOnly,
      },
      certificateArn: props.certificateArn,
    });
    this.httpApi = edge.httpApi;
    this.distribution = edge.distribution;

    const alertEmail = (
      props.alertEmail ||
      String(this.node.tryGetContext("alertEmail") || "") ||
      process.env.ALERT_EMAIL ||
      ""
    ).trim();
    new ApiMonitoring(this, "Monitoring", {
      serviceName: SERVICE_NAME,
      stage,
      apiFunction: fn,
      httpApi: this.httpApi,
      alertEmail: alertEmail || undefined,
    });

    emitStandardOutputs(this, {
      siteBucket: this.siteBucket,
      distribution: this.distribution,
      fn,
      repository: this.apiRepository,
      httpApi: this.httpApi,
      domainName: props.domainName,
    });
  }
}
