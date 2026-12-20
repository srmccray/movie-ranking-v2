import * as cdk from "aws-cdk-lib";
import * as apigwv2 from "aws-cdk-lib/aws-apigatewayv2";
import * as apigwv2Integrations from "aws-cdk-lib/aws-apigatewayv2-integrations";
import * as cloudfront from "aws-cdk-lib/aws-cloudfront";
import * as origins from "aws-cdk-lib/aws-cloudfront-origins";
import * as lambda from "aws-cdk-lib/aws-lambda";
import * as s3 from "aws-cdk-lib/aws-s3";
import { attachAliasRecords, resolveCustomDomain } from "./domain";

export const SPA_REWRITE_CODE = [
  "function handler(event) {",
  "  var request = event.request;",
  "  var uri = request.uri;",
  "  if (uri === '/' || uri.indexOf('.') === -1) {",
  "    request.uri = '/index.html';",
  "  }",
  "  return request;",
  "}",
].join("\n");

export interface EdgeRoutingProps {
  nameSuffix: string;
  domainName?: string;
  hostedZoneName?: string;
  certificateArn?: string;
  hostedZoneId?: string;
  siteBucket: s3.Bucket;
  liveAlias: lambda.Alias;
}

export interface EdgeRoutingResult {
  httpApi: apigwv2.HttpApi;
  distribution: cloudfront.Distribution;
}

export function createEdgeRouting(
  scope: cdk.Stack,
  props: EdgeRoutingProps,
): EdgeRoutingResult {
  const lambdaIntegration = new apigwv2Integrations.HttpLambdaIntegration(
    "ApiLambdaIntegration",
    props.liveAlias,
  );

  const httpApi = new apigwv2.HttpApi(scope, "HttpApi", {
    apiName: `movie-ranking-v2-api${props.nameSuffix}`,
  });
  httpApi.addRoutes({
    path: "/api/{proxy+}",
    methods: [apigwv2.HttpMethod.ANY],
    integration: lambdaIntegration,
  });
  httpApi.addRoutes({
    path: "/healthz",
    methods: [apigwv2.HttpMethod.GET],
    integration: lambdaIntegration,
  });

  const apiOriginDomain = cdk.Fn.select(
    2,
    cdk.Fn.split("/", httpApi.apiEndpoint),
  );
  const apiOrigin = new origins.HttpOrigin(apiOriginDomain, {
    protocolPolicy: cloudfront.OriginProtocolPolicy.HTTPS_ONLY,
  });
  const apiBehavior: cloudfront.BehaviorOptions = {
    origin: apiOrigin,
    allowedMethods: cloudfront.AllowedMethods.ALLOW_ALL,
    viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
    cachePolicy: cloudfront.CachePolicy.CACHING_DISABLED,
    originRequestPolicy:
      cloudfront.OriginRequestPolicy.ALL_VIEWER_EXCEPT_HOST_HEADER,
  };

  const spaRewriteFn = new cloudfront.Function(scope, "SpaRewriteFunction", {
    code: cloudfront.FunctionCode.fromInline(SPA_REWRITE_CODE),
  });

  const domainRouting = resolveCustomDomain(scope, {
    domainName: props.domainName,
    hostedZoneName: props.hostedZoneName,
    certificateArn: props.certificateArn,
    hostedZoneId: props.hostedZoneId,
  });

  const distribution = new cloudfront.Distribution(scope, "SiteDistribution", {
    defaultRootObject: "index.html",
    domainNames: domainRouting.domainNames,
    certificate: domainRouting.certificate,
    defaultBehavior: {
      origin: origins.S3BucketOrigin.withOriginAccessControl(props.siteBucket),
      viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
      cachePolicy: cloudfront.CachePolicy.CACHING_OPTIMIZED,
      functionAssociations: [
        {
          function: spaRewriteFn,
          eventType: cloudfront.FunctionEventType.VIEWER_REQUEST,
        },
      ],
    },
    additionalBehaviors: {
      "/api/*": apiBehavior,
      "/healthz": apiBehavior,
    },
  });

  attachAliasRecords(
    scope,
    distribution,
    props.domainName,
    domainRouting.hostedZone,
  );

  return { httpApi, distribution };
}
