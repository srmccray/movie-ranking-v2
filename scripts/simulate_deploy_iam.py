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
    "sts:AssumeRole",
)

_REPLACEMENT_RE = re.compile(
    r"requires replacement|\[-\].*AWS::|destroy and recreate",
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
        if _REPLACEMENT_RE.search(line):
            findings.append(line.strip())
    return findings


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

    kwargs: dict[str, Any] = {
        "PolicySourceArn": role_arn,
        "ActionNames": list(actions),
    }
    if resource_arns:
        kwargs["ResourceArns"] = resource_arns
    resp = iam_client.simulate_principal_policy(**kwargs)
    return evaluate_simulation_results(list(resp.get("EvaluationResults", [])))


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
