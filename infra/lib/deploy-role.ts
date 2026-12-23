import * as cdk from "aws-cdk-lib";
import * as iam from "aws-cdk-lib/aws-iam";
import { Construct } from "constructs";

export interface MovieRankingOidcRoleStackProps extends cdk.StackProps {
  githubRepo: string;
  stackNamePrefix: string;
  cleanSsmPrefix: string;
  siteBucketName?: string;
  distributionId?: string;
  cdkQualifier?: string;
}

export class MovieRankingOidcRoleStack extends cdk.Stack {
  public readonly deployRole: iam.Role;
  public readonly preflightRole: iam.Role;

  constructor(
    scope: Construct,
    id: string,
    props: MovieRankingOidcRoleStackProps,
  ) {
    super(scope, id, props);

    const oidcProviderArn = `arn:aws:iam::${this.account}:oidc-provider/token.actions.githubusercontent.com`;
    const [githubOwner, githubRepoName] = props.githubRepo.split("/", 2);
    const trustCondition = {
      StringEquals: {
        "token.actions.githubusercontent.com:aud": "sts.amazonaws.com",
      },
      StringLike: {
        "token.actions.githubusercontent.com:sub": [
          `repo:${props.githubRepo}:*`,
          `repo:${githubOwner}@*/${githubRepoName}@*:*`,
        ],
      },
    };

    this.deployRole = new iam.Role(this, "GitHubActionsDeployRole", {
      roleName: "movie-ranking-v2-deploy",
      assumedBy: new iam.FederatedPrincipal(
        oidcProviderArn,
        trustCondition,
        "sts:AssumeRoleWithWebIdentity",
      ),
    });

    const qualifier = (props.cdkQualifier || "hnb659fds").trim() || "hnb659fds";
    const bucketPattern = (
      props.siteBucketName || `${props.stackNamePrefix.toLowerCase()}-*`
    ).trim();
    const distPattern = (props.distributionId || "*").trim();

    this.deployRole.addToPolicy(
      new iam.PolicyStatement({
        actions: ["s3:ListBucket", "s3:GetObject", "s3:PutObject", "s3:DeleteObject"],
        resources: [
          `arn:aws:s3:::${bucketPattern}`,
          `arn:aws:s3:::${bucketPattern}/*`,
        ],
      }),
    );
    this.deployRole.addToPolicy(
      new iam.PolicyStatement({
        actions: ["ecr:GetAuthorizationToken"],
        resources: ["*"],
      }),
    );
    this.deployRole.addToPolicy(
      new iam.PolicyStatement({
        actions: [
          "ecr:BatchCheckLayerAvailability",
          "ecr:BatchGetImage",
          "ecr:CompleteLayerUpload",
          "ecr:GetDownloadUrlForLayer",
          "ecr:GetRepositoryPolicy",
          "ecr:InitiateLayerUpload",
          "ecr:PutImage",
          "ecr:SetRepositoryPolicy",
          "ecr:UploadLayerPart",
        ],
        resources: [
          `arn:aws:ecr:${this.region}:${this.account}:repository/movie-ranking-v2-api*`,
        ],
      }),
    );
    this.deployRole.addToPolicy(
      new iam.PolicyStatement({
        actions: ["cloudfront:CreateInvalidation"],
        resources: [
          `arn:aws:cloudfront::${this.account}:distribution/${distPattern}`,
        ],
      }),
    );
    this.deployRole.addToPolicy(
      new iam.PolicyStatement({
        actions: [
          "lambda:UpdateFunctionCode",
          "lambda:GetFunction",
          "lambda:GetFunctionConfiguration",
          "lambda:PublishVersion",
          "lambda:GetAlias",
          "lambda:UpdateAlias",
          "lambda:CreateAlias",
        ],
        resources: [
          `arn:aws:lambda:${this.region}:${this.account}:function:movie-ranking-v2-api*`,
          `arn:aws:lambda:${this.region}:${this.account}:function:movie-ranking-v2-api*:*`,
        ],
      }),
    );
    this.deployRole.addToPolicy(
      new iam.PolicyStatement({
        actions: ["ssm:GetParameter", "ssm:GetParametersByPath"],
        resources: [
          `arn:aws:ssm:${this.region}:${this.account}:parameter/${props.cleanSsmPrefix}/*`,
        ],
      }),
    );
    this.deployRole.addToPolicy(
      new iam.PolicyStatement({
        actions: ["sts:AssumeRole"],
        resources: [
          `arn:aws:iam::${this.account}:role/cdk-${qualifier}-*-role-${this.account}-${this.region}`,
        ],
      }),
    );
    this.deployRole.addToPolicy(
      new iam.PolicyStatement({
        actions: ["cloudformation:DescribeStacks"],
        resources: [
          `arn:aws:cloudformation:${this.region}:${this.account}:stack/${props.stackNamePrefix}*/*`,
        ],
      }),
    );

    this.preflightRole = new iam.Role(this, "GitHubActionsPreflightRole", {
      roleName: "movie-ranking-v2-preflight",
      assumedBy: new iam.FederatedPrincipal(
        oidcProviderArn,
        trustCondition,
        "sts:AssumeRoleWithWebIdentity",
      ),
    });

    this.preflightRole.addToPolicy(
      new iam.PolicyStatement({
        actions: [
          "cloudformation:DescribeStacks",
          "cloudformation:DescribeStackEvents",
          "cloudformation:DescribeStackResources",
          "cloudformation:GetTemplate",
        ],
        resources: [
          `arn:aws:cloudformation:${this.region}:${this.account}:stack/${props.stackNamePrefix}*/*`,
        ],
      }),
    );
    this.preflightRole.addToPolicy(
      new iam.PolicyStatement({
        actions: [
          "iam:SimulatePrincipalPolicy",
          "iam:GetRole",
          "iam:GetRolePolicy",
          "iam:ListRolePolicies",
          "iam:ListAttachedRolePolicies",
        ],
        resources: [
          `arn:aws:iam::${this.account}:role/movie-ranking-v2-deploy*`,
        ],
      }),
    );
    this.preflightRole.addToPolicy(
      new iam.PolicyStatement({
        actions: ["iam:GetPolicy", "iam:GetPolicyVersion"],
        resources: [
          `arn:aws:iam::${this.account}:policy/movie-ranking-v2-*`,
        ],
      }),
    );
    this.preflightRole.addToPolicy(
      new iam.PolicyStatement({
        actions: ["sts:AssumeRole"],
        resources: [
          `arn:aws:iam::${this.account}:role/cdk-${qualifier}-lookup-role-${this.account}-${this.region}`,
        ],
      }),
    );
    this.preflightRole.addToPolicy(
      new iam.PolicyStatement({
        actions: ["ssm:GetParameter"],
        resources: [
          `arn:aws:ssm:${this.region}:${this.account}:parameter/cdk-bootstrap/${qualifier}/*`,
        ],
      }),
    );

    new cdk.CfnOutput(this, "DeployRoleArn", {
      value: this.deployRole.roleArn,
    });
    new cdk.CfnOutput(this, "PreflightRoleArn", {
      value: this.preflightRole.roleArn,
    });
  }
}
