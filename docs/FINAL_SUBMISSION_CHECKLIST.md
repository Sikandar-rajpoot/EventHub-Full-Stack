# LHPK6019 final submission checklist

Use **14 December 2026 at 10:00 am** as the planning deadline. Confirm the submission time zone and official cutoff with the module site because the supplied instructions also mention 3:00 pm. The original assessment brief was not present in this workspace. Confirm its accepted file formats, exact word-count exclusions and submission destination.

| Item | Status | Evidence or action |
| --- | --- | --- |
| Working frontend and build | COMPLETED | Vite build, mobile browser checkout and organiser workflow passed. |
| Working API and MongoDB | COMPLETED | Replica-set integration and Compose health passed. |
| CRUD and permissions | COMPLETED | Event lifecycle, authentication, scoped bookings and admin activation verified. |
| WebSockets | COMPLETED | Booking and cancellation propagated across independent browser contexts. Reconnect was tested. |
| Docker | COMPLETED | Compose configuration, builds, health checks and browser flow passed using alternate local ports. |
| Unit, integration and system testing | COMPLETED | [Testing evidence and replay](TESTING.md) |
| Dependency audit and basic secret scan | COMPLETED | Both current audits report zero vulnerabilities. Review staged files before committing. |
| GitHub Actions configuration | COMPLETED | Local actionlint validation. |
| Hosted GitHub Actions | NOT VERIFIED | Check Actions after an approved push or pull request to the assigned repository. |
| Report source and PDF | COMPLETED | [Editable report](REPORT.md) and [PDF](EventHub-LHPK6019-Report.pdf). Add student ID and confirmed links before upload. |
| Assigned source URL | PARTIAL | Current remote is the personal account's `Sikandar-rajpoot/EventHub-Full-Stack`. Confirm the exact repo and branch expected by your lecturer. |
| Hosted frontend | PARTIAL | Supplied Vercel URL returned HTTP 200. Confirm the deployed revision and verify its required features. |
| Narrated Unlisted demo | PARTIAL | [Script prepared](VIDEO_SCRIPT.md). Record one video in your own voice, upload as **Unlisted**, verify link access while signed out and keep it available for at least two months. |
| LMS upload | BLOCKED | Student action after completing the report details, link checks and repository confirmation. |

GitHub’s current education documentation states that GitHub Classroom shut down on 28 August 2026. Ask your lecturer whether the course uses a previously assigned repository, a replacement platform or explicit permission to use the personal repo. Confirm the required URL before pushing. [GitHub Education](https://docs.github.com/en/education/manage-coursework-with-github-classroom)

## Review and commit locally

```powershell
git status --short
git add -- .gitignore .dockerignore .env.example .github/workflows/ci.yml docker-compose.yml README.md package.json client server docs scripts
git diff --cached --check
git diff --cached --name-only
git diff --cached --stat
git diff --cached
git commit -m "Complete EventHub full-stack assessment"
```

After confirming the submission destination and approving the push, use the exact remote and branch supplied by your lecturer. If the personal remote is explicitly approved for `main`, the push command is `git push origin main`. If an assigned repository is supplied, add it separately and push to the branch requested by the course.

```powershell
git remote add coursework '<confirmed-assigned-repository-url>'
git remote -v
git push coursework 'HEAD:<confirmed-target-branch>'
```

Open the final repository, Actions run, website and Unlisted video as a signed-out viewer where possible. Enter the verified links and student ID in the report, export the final PDF and submit the required files to the LMS. Confirm the LMS receipt.

To re-export the report after changing its details, use Chrome and the local exporter.

```powershell
npm.cmd install --prefix .submission-verification --no-save --no-package-lock playwright-core marked
node scripts/export-report.cjs
```
