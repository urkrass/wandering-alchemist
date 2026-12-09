# Hosting the classroom service

The Blueprint provisions one free Node.js web service in Frankfurt. No database is needed. It installs only server production dependencies, starts the Colyseus process from the repository root and probes `/health`. Students can keep playing the solo chapter on Pages while a sleeping server wakes up.

## Deployed school service

The free Frankfurt service's initial deployment reached **Live** on 9 December 2026 at 11:43 UTC. External Chromium checks returned HTTP 200 from the health endpoint and teacher sign-in page. An unauthenticated request to the administrative API returned HTTP 401.

[Public health endpoint](https://wandering-alchemist-classroom-33wa.onrender.com/health) · [Teacher sign-in](https://wandering-alchemist-classroom-33wa.onrender.com/teacher) · [Owner's service dashboard](https://dashboard.render.com/web/srv-dccjte5bedkc73efqda0)

## First deployment

1. Publish the repository, including `render.yaml`, `server/` and `shared/`, on its `main` branch.
2. Open the Render dashboard, select the school workspace and create a Blueprint from the repository. Review the planned creation of one **Free** web service in Frankfurt. A second Blueprint creates a separate classroom, so subsequent updates should use the existing one.
3. Apply the Blueprint and open the resulting service. Wait for the deployment status **Live**. Open the service's actual HTTPS address followed by `/health`. It should return an object with `ok` set to `true`, `service` set to `wandering-alchemist` and `version` set to `1`.
4. For the Pages build, set `VITE_MULTIPLAYER_URL` to this service's HTTPS origin. Redeploy the Pages build so its runtime configuration reaches the RPG and student examples.
5. Open `/teacher` at the Render origin. A workspace administrator can retrieve the initial `TEACHER_SECRET` privately in the service's Environment settings. Render generates this secret at service creation. Sign in, open a class and share the temporary class key with students. Send each table its own game and room invitation.

The repository contains only the generation directive for the teacher secret. The SDK authenticates with temporary class keys and room invitations. For the classroom sequence and session lifetimes, see [server operations](server-operations.md).

## Availability and capacity

The service keeps each lesson's state in memory. A restart, redeployment or spin-down ends its active rooms. Render can spin down an idle free web service after 15 minutes and describes a typical wake-up of about a minute. Open the teacher dashboard shortly before a lesson to wake it and enable room creation. Free instances share the workspace's included usage, including outbound bandwidth and build minutes. The workspace owner can review current usage and billing in Render settings. [Free-service limits](https://render.com/docs/free)

The free service completed a 10-, 20- and 30-client public RPG trial, plus a two-browser cooperative walkthrough of the published starter. The network and test duration are recorded alongside each result. [Public classroom verification](hosted-classroom-qa.md) · [Local performance report](server-performance.md)

## Classroom game origins

Student projects can run from separate hosts with the same endpoint. The teacher gate is paused on process startup. The optional `ALLOWED_ORIGINS` environment variable accepts a comma-separated list of exact browser origins when a school wants to restrict play to specific hosts. Include the origin of the Pages edition and each approved student-hosting origin. Administrative actions have their own same-origin and teacher-authentication checks.

## Reproducing the production build

From the repository root, run the two commands recorded in the Blueprint. Provide the teacher secret privately through the process environment. The service binds to the port supplied by Render. The `server` and `shared` paths are both required at runtime.

```sh
npm --prefix server ci --omit=dev
node server/index.js
```

[Blueprint format and generated-secret behavior](https://render.com/docs/blueprint-spec) · [Web services and port binding](https://render.com/docs/web-services)
