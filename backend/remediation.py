import os
import json
from typing import Dict, Any, Optional

try:
    from github import Github, GithubException
except ImportError:
    Github = None

class RemediationAgent:
    """
    Tier 3 Remediation Agent:
    Generates unified Git patches and dispatches automated Pull Requests
    to self-heal failed CI/CD configurations.
    """

    @staticmethod
    def generate_patch(prediction: str, details: Dict[str, Any]) -> Dict[str, Any]:
        """
        Creates a clean unified diff patch and commit message based on the failure category.
        """
        pred_lower = prediction.lower()
        terminal_cmd = details.get("terminal_command", "")

        if "dependency" in pred_lower:
            patch_content = (
                "--- a/.github/workflows/ci.yml\n"
                "+++ b/.github/workflows/ci.yml\n"
                "@@ -18,3 +18,3 @@\n"
                "-      run: npm install\n"
                "+      run: npm install --legacy-peer-deps\n"
            )
            commit_msg = "fix(ci): bypass peer dependency conflict with --legacy-peer-deps"
            file_target = ".github/workflows/ci.yml"

        elif "timeout" in pred_lower:
            patch_content = (
                "--- a/.github/workflows/ci.yml\n"
                "+++ b/.github/workflows/ci.yml\n"
                "@@ -10,2 +10,3 @@\n"
                "     runs-on: ubuntu-latest\n"
                "+    timeout-minutes: 30\n"
            )
            commit_msg = "fix(ci): increase job timeout limit to 30 minutes"
            file_target = ".github/workflows/ci.yml"

        elif "oom" in pred_lower:
            patch_content = (
                "--- a/.github/workflows/ci.yml\n"
                "+++ b/.github/workflows/ci.yml\n"
                "@@ -14,2 +14,4 @@\n"
                "     steps:\n"
                "+      - name: Increase Node Memory Limit\n"
                "+        run: echo \"NODE_OPTIONS=--max-old-space-size=4096\" >> $GITHUB_ENV\n"
            )
            commit_msg = "fix(ci): increase node heap memory allocation to prevent OOM 137"
            file_target = ".github/workflows/ci.yml"

        else:
            patch_content = (
                "# OpsMedic General Remediation Advisory\n"
                f"# Run the following command in repository root:\n"
                f"{terminal_cmd}\n"
            )
            commit_msg = f"fix(ci): OpsMedic remediation for {prediction}"
            file_target = "REMEDIATION.md"

        return {
            "patch_diff": patch_content,
            "commit_message": commit_msg,
            "target_file": file_target,
            "command": terminal_cmd
        }

    @staticmethod
    def create_github_pr(
        repo_full_name: str,
        github_token: str,
        patch_info: Dict[str, Any],
        run_id: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Creates a new branch on GitHub, applies the remediation patch, and opens a Pull Request.
        """
        if not Github:
            return {"status": "error", "message": "PyGithub library is not installed"}

        if not github_token or not repo_full_name:
            return {"status": "error", "message": "GitHub token and repository name are required to create a PR"}

        try:
            gh = Github(github_token)
            repo = gh.get_repo(repo_full_name)
            default_branch = repo.default_branch
            sb = repo.get_branch(default_branch)

            branch_name = f"opsmedic/remediate-{run_id or 'run'}"

            # Create branch from default branch
            try:
                repo.create_git_ref(ref=f"refs/heads/{branch_name}", sha=sb.commit.sha)
            except GithubException as ge:
                if ge.status == 422:
                    # Branch might already exist, update it
                    pass
                else:
                    raise ge

            # Update or create the target file
            target_path = patch_info["target_file"]
            try:
                existing_file = repo.get_contents(target_path, ref=branch_name)
                # Append or update
                updated_content = existing_file.decoded_content.decode("utf-8") + "\n" + patch_info["patch_diff"]
                repo.update_file(
                    path=target_path,
                    message=patch_info["commit_message"],
                    content=updated_content,
                    sha=existing_file.sha,
                    branch=branch_name
                )
            except GithubException:
                repo.create_file(
                    path=target_path,
                    message=patch_info["commit_message"],
                    content=patch_info["patch_diff"],
                    branch=branch_name
                )

            # Open PR
            pr_body = (
                "## 🏥 OpsMedic Automated CI/CD Remediation\n\n"
                f"**Trigger:** Automated failure diagnosis for `{patch_info.get('target_file')}`\n\n"
                f"### Proposed Fix:\n```bash\n{patch_info.get('command')}\n```\n\n"
                "### Patch Preview:\n```diff\n"
                f"{patch_info.get('patch_diff')}\n"
                "```\n\n"
                "*Generated automatically by OpsMedic.*"
            )

            pr = repo.create_pull(
                title=f"🤖 [OpsMedic] {patch_info['commit_message']}",
                body=pr_body,
                head=branch_name,
                base=default_branch
            )

            return {
                "status": "success",
                "pr_url": pr.html_url,
                "pr_number": pr.number,
                "branch": branch_name
            }

        except Exception as e:
            return {"status": "error", "message": f"GitHub API error: {str(e)}"}

remediation_agent = RemediationAgent()
