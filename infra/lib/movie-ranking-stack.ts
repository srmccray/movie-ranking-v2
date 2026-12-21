import * as path from "node:path";
import * as cdk from "aws-cdk-lib";
import * as apigwv2 from "aws-cdk-lib/aws-apigatewayv2";
import * as cloudfront from "aws-cdk-lib/aws-cloudfront";
import * as ecr from "aws-cdk-lib/aws-ecr";
import * as ecrAssets from "aws-cdk-lib/aws-ecr-assets";
import * as iam from "aws-cdk-lib/aws-iam";
import * as lambda from "aws-cdk-lib/aws-lambda";
import * as logs from "aws-cdk-lib/aws-logs";
import * as s3 from "aws-cdk-lib/aws-s3";
import { Construct } from "constructs";
import { createEdgeRouting } from "./edge-routing";

export interface MovieRankingStackProps extends cdk.StackProps {
  stage?: string;
  ssmParameterPrefix: string;
  domainName?: string;
  hostedZoneName?: string;
  certificateArn?: string;
  hostedZoneId?: string;
}

const DOCKER_ASSET_EXCLUDES = [
  "web",
  "web/**",
  "infra",
  "infra/**",
  "tests",
  "tests/**",
  "docs",
  "docs/**",
  "site",
  "site/**",
  "node_modules",
  "node_modules/**",
  ".venv",
  ".venv/**",
  ".worktrees",
  ".worktrees/**",
  ".git",
  ".git/**",
  ".pytest_cache",
  ".pytest_cache/**",
  ".hypothesis",
  ".hypothesis/**",
  ".mutmut-cache",
  ".mutmut-cache/**",
  ".cdk.out",
  ".cdk.out/**",
  ".env*",
  "**/__pycache__",
  "**/__pycache__/**",
];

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
    const nameSuffix = stage === "prod" ? "" : `-${stage}`;

    this.siteBucket = new s3.Bucket(this, "SiteBucket", {
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      encryption: s3.BucketEncryption.S3_MANAGED,
      enforceSSL: true,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
    });

    this.apiRepository = new ecr.Repository(this, "ApiRepository", {
      repositoryName: `movie-ranking-v2-api${nameSuffix}`,
      imageScanOnPush: true,
      removalPolicy: cdk.RemovalPolicy.RETAIN,
      lifecycleRules: [
        {
          maxImageCount: 10,
          description: "Retain latest 10 Lambda container images",
        },
      ],
    });

    const logGroup = new logs.LogGroup(this, "ApiLogGroup", {
      retention: logs.RetentionDays.TWO_WEEKS,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    this.apiFunction = new lambda.DockerImageFunction(this, "ApiFunction", {
      functionName: `movie-ranking-v2-api${nameSuffix}`,
      architecture: lambda.Architecture.ARM_64,
      memorySize: 512,
      timeout: cdk.Duration.seconds(15),
      tracing: lambda.Tracing.ACTIVE,
      logGroup,
      code: lambda.DockerImageCode.fromImageAsset(
        path.resolve(__dirname, "../.."),
        {
          platform: ecrAssets.Platform.LINUX_ARM64,
          exclude: DOCKER_ASSET_EXCLUDES,
        },
      ),
      environment: {
        APP_ENV: "production",
        SSM_PARAMETER_PREFIX: props.ssmParameterPrefix,
      },
    });

    const cleanPrefix = props.ssmParameterPrefix.replace(/^\/+|\/+$/g, "");
    this.apiFunction.addToRolePolicy(
      new iam.PolicyStatement({
        actions: ["ssm:GetParameter", "ssm:GetParametersByPath"],
        resources: [
          `arn:aws:ssm:${this.region}:${this.account}:parameter/${cleanPrefix}/*`,
        ],
      }),
    );

    this.apiRepository.grantPull(this.apiFunction);
    this.apiRepository.addToResourcePolicy(
      new iam.PolicyStatement({
        principals: [new iam.ServicePrincipal("lambda.amazonaws.com")],
        actions: ["ecr:BatchGetImage", "ecr:GetDownloadUrlForLayer"],
        conditions: {
          StringLike: {
            "aws:sourceArn": `arn:aws:lambda:${this.region}:${this.account}:function:movie-ranking-v2-api*`,
          },
        },
      }),
    );

    const initialVersion = this.apiFunction.currentVersion;
    this.liveAlias = new lambda.Alias(this, "LiveAlias", {
      aliasName: "live",
      version: initialVersion,
    });

    const edge = createEdgeRouting(this, {
      nameSuffix,
      domainName: props.domainName,
      hostedZoneName: props.hostedZoneName,
      certificateArn: props.certificateArn,
      hostedZoneId: props.hostedZoneId,
      siteBucket: this.siteBucket,
      liveAlias: this.liveAlias,
    });
    this.httpApi = edge.httpApi;
    this.distribution = edge.distribution;

    new cdk.CfnOutput(this, "CloudFrontUrl", {
      value: `https://${this.distribution.distributionDomainName}`,
    });
    new cdk.CfnOutput(this, "DomainUrl", {
      value: props.domainName
        ? `https://${props.domainName}`
        : `https://${this.distribution.distributionDomainName}`,
    });
    new cdk.CfnOutput(this, "HttpApiEndpoint", {
      value: this.httpApi.apiEndpoint,
    });
    new cdk.CfnOutput(this, "SiteBucketName", {
      value: this.siteBucket.bucketName,
    });
    new cdk.CfnOutput(this, "LambdaFunctionName", {
      value: this.apiFunction.functionName,
    });
    new cdk.CfnOutput(this, "DistributionId", {
      value: this.distribution.distributionId,
    });
    new cdk.CfnOutput(this, "EcrRepositoryUri", {
      value: this.apiRepository.repositoryUri,
    });
  }
}
