"""PR-time AWS IAM policy simulation and cdk diff replacement detector."""

from __future__ import annotations

import argparse
import json
import re
import sys
from dataclasses import asdict, dataclass
from pathlib import Path
from typing import Any, Protocol

REQUIRED_DEPLOY_ACTIONS: tuple[str, ...] = (
    "cloudformation:DescribeStacks",
    "ssm:GetParameter",
    "ssm:GetParametersByPath",
    "lambda:UpdateFunctionCode",
    "lambda:GetFunction",
    "lambda:GetFunctionConfiguration",
    "lambda:PublishVersion",
    "lambda:GetAlias",
    "lambda:UpdateAlias",
    "lambda:CreateAlias",
    "cloudfront:CreateInvalidation",
    "ecr:GetAuthorizationToken",
    "ecr:BatchCheckLayerAvailability",
    "ecr:InitiateLayerUpload",
    "ecr:UploadLayerPart",
    "ecr:CompleteLayerUpload",
    "ecr:PutImage",
    "ecr:BatchGetImage",
    "ecr:GetDownloadUrlForLayer",
    "ecr:GetRepositoryPolicy",
    "ecr:SetRepositoryPolicy",
    "s3:ListBucket",
    "s3:GetObject",
    "s3:PutObject",
    "s3:DeleteObject",
    "sts:AssumeRole",
)

_REPLACEMENT_RE = re.compile(
    r"requires replacement|^\s*\[-\]\s+AWS::|destroy and recreate",
    re.IGNORECASE,
)


class IamSimulatorClient(Protocol):
    """Minimal IAM simulate_principal_policy protocol for dependency injection."""

    def simulate_principal_policy(
        self,
        *,
        PolicySourceArn: str,
        ActionNames: list[str],
        ResourceArns: list[str] | None = None,
    ) -> dict[str, Any]:
        """Simulate IAM actions for the given role ARN."""
        ...


@dataclass(frozen=True)
class SimulationReport:
    """Evaluated outcome of IAM policy simulation."""

    compliant: bool
    allowed_actions: tuple[str, ...]
    denied_actions: tuple[str, ...]
    decisions: dict[str, str]


def evaluate_simulation_results(results: list[dict[str, Any]]) -> SimulationReport:
    """Classify simulation results; any non-'allowed' decision marks the report non-compliant."""
    decisions: dict[str, str] = {}
    allowed: list[str] = []
    denied: list[str] = []
    for entry in results:
        action = str(entry.get("EvalActionName", "")).strip()
        decision = str(entry.get("EvalDecision", "implicitDeny")).strip()
        if not action:
            continue
        decisions[action] = decision
        if decision == "allowed":
            allowed.append(action)
        else:
            denied.append(action)
    return SimulationReport(
        compliant=bool(decisions) and not denied,
        allowed_actions=tuple(sorted(allowed)),
        denied_actions=tuple(sorted(denied)),
        decisions=decisions,
    )


def detect_cdk_diff_replacements(diff_text: str) -> list[str]:
    """Return lines from `cdk diff` output indicating resource replacement or deletion."""
    findings: list[str] = []
    for line in diff_text.splitlines():
        if "AWS::Lambda::Version" in line:
            continue
        if _REPLACEMENT_RE.search(line):
            findings.append(line.strip())
    return findings


def default_action_resources(
    role_arn: str,
    *,
    region: str = "us-east-1",
    stack_prefix: str = "MovieRankingV2Stack",
    ssm_prefix: str = "movie-ranking-v2/prod",
    fn_name: str = "movie-ranking-v2-api",
    repo_name: str = "movie-ranking-v2-api",
) -> dict[str, str]:
    """Build concrete target resource ARNs per IAM action for accurate simulation."""
    parts = role_arn.split(":")
    account = parts[4] if len(parts) > 4 and parts[4] else "000000000000"
    cfn_arn = f"arn:aws:cloudformation:{region}:{account}:stack/{stack_prefix}/example"
    ssm_arn = f"arn:aws:ssm:{region}:{account}:parameter/{ssm_prefix}/DATABASE_URL"
    cdk_role_arn = f"arn:aws:iam::{account}:role/cdk-hnb659fds-deploy-role-{account}-{region}"
    s3_bucket_arn = "arn:aws:s3:::movierankingv2stack-example"
    s3_obj_arn = f"{s3_bucket_arn}/index.html"
    return {
        "cloudformation:DescribeStacks": cfn_arn,
        "ssm:GetParameter": ssm_arn,
        "ssm:GetParametersByPath": ssm_arn,
        "lambda:UpdateFunctionCode": f"arn:aws:lambda:{region}:{account}:function:{fn_name}",
        "lambda:GetFunction": f"arn:aws:lambda:{region}:{account}:function:{fn_name}",
        "lambda:GetFunctionConfiguration": f"arn:aws:lambda:{region}:{account}:function:{fn_name}",
        "lambda:PublishVersion": f"arn:aws:lambda:{region}:{account}:function:{fn_name}",
        "lambda:GetAlias": f"arn:aws:lambda:{region}:{account}:function:{fn_name}",
        "lambda:UpdateAlias": f"arn:aws:lambda:{region}:{account}:function:{fn_name}",
        "lambda:CreateAlias": f"arn:aws:lambda:{region}:{account}:function:{fn_name}",
        "cloudfront:CreateInvalidation": f"arn:aws:cloudfront::{account}:distribution/EEXAMPLE",
        "ecr:GetAuthorizationToken": "*",
        "ecr:BatchCheckLayerAvailability": f"arn:aws:ecr:{region}:{account}:repository/{repo_name}",
        "ecr:InitiateLayerUpload": f"arn:aws:ecr:{region}:{account}:repository/{repo_name}",
        "ecr:UploadLayerPart": f"arn:aws:ecr:{region}:{account}:repository/{repo_name}",
        "ecr:CompleteLayerUpload": f"arn:aws:ecr:{region}:{account}:repository/{repo_name}",
        "ecr:PutImage": f"arn:aws:ecr:{region}:{account}:repository/{repo_name}",
        "ecr:BatchGetImage": f"arn:aws:ecr:{region}:{account}:repository/{repo_name}",
        "ecr:GetDownloadUrlForLayer": f"arn:aws:ecr:{region}:{account}:repository/{repo_name}",
        "ecr:GetRepositoryPolicy": f"arn:aws:ecr:{region}:{account}:repository/{repo_name}",
        "ecr:SetRepositoryPolicy": f"arn:aws:ecr:{region}:{account}:repository/{repo_name}",
        "s3:ListBucket": s3_bucket_arn,
        "s3:GetObject": s3_obj_arn,
        "s3:PutObject": s3_obj_arn,
        "s3:DeleteObject": s3_obj_arn,
        "sts:AssumeRole": cdk_role_arn,
    }


def simulate_deploy_role(
    *,
    role_arn: str,
    actions: tuple[str, ...] = REQUIRED_DEPLOY_ACTIONS,
    resource_arns: list[str] | None = None,
    iam_client: IamSimulatorClient | None = None,
    region_name: str = "us-east-1",
) -> SimulationReport:
    """Simulate required deploy.yml IAM actions against role_arn."""
    if iam_client is None:
        import boto3

        iam_client = boto3.client("iam", region_name=region_name)

    if resource_arns:
        resp = iam_client.simulate_principal_policy(
            PolicySourceArn=role_arn,
            ActionNames=list(actions),
            ResourceArns=resource_arns,
        )
        return evaluate_simulation_results(list(resp.get("EvaluationResults", [])))

    target_map = default_action_resources(role_arn, region=region_name)
    by_resource: dict[str, list[str]] = {}
    for action in actions:
        res = target_map.get(action, "*")
        by_resource.setdefault(res, []).append(action)

    all_results: list[dict[str, Any]] = []
    for res, group_actions in by_resource.items():
        resp = iam_client.simulate_principal_policy(
            PolicySourceArn=role_arn,
            ActionNames=group_actions,
            ResourceArns=[res],
        )
        all_results.extend(resp.get("EvaluationResults", []))
    return evaluate_simulation_results(all_results)


def _parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Simulate deploy role IAM permissions and scan cdk diff replacements."
    )
    parser.add_argument("--role-arn", default="")
    parser.add_argument("--region", default="us-east-1")
    parser.add_argument("--check-diff-file", type=Path, default=None)
    parser.add_argument("--fail-on-replacement", action="store_true")
    parser.add_argument("--json", dest="as_json", action="store_true")
    return parser.parse_args(argv)


def main(
    argv: list[str] | None = None,
    *,
    iam_client: IamSimulatorClient | None = None,
) -> int:
    """CLI entrypoint for IAM simulation and cdk diff replacement checks."""
    args = _parse_args(argv)
    output: dict[str, Any] = {}
    exit_code = 0

    if args.check_diff_file is not None:
        diff_text = args.check_diff_file.read_text(encoding="utf-8")
        replacements = detect_cdk_diff_replacements(diff_text)
        output["replacements"] = replacements
        if replacements and args.fail_on_replacement:
            exit_code = 1

    if args.role_arn:
        report = simulate_deploy_role(
            role_arn=args.role_arn,
            iam_client=iam_client,
            region_name=args.region,
        )
        output["simulation"] = asdict(report)
        if not report.compliant:
            exit_code = 1

    if args.as_json:
        sys.stdout.write(json.dumps(output, indent=2) + "\n")
    else:
        for key, value in output.items():
            sys.stdout.write(f"{key}: {value}\n")
    return exit_code


if __name__ == "__main__":
    raise SystemExit(main())
