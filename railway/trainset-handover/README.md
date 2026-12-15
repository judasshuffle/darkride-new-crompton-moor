# New Crompton Moor · Trainset engineering handover

**[Start with the brief for Caity](CAITY-TRAINSET-BRIEF.md)** — requirements, incident timeline, last known state and acceptance tests. Snapshot: 15 December 2026. These are investigation materials, not a working release or instructions to restart the railway.

| Purpose | Files |
|---|---|
| Automatic movement assignments | [Mallard](MALLARD-HEADLESS-CONTINUOUS.js) and [BTTF](BTTF-HEADLESS-CONTINUOUS.js) |
| Formation, offsets and three connected route sections | [BTTF service data](BTTF-KEEPER-SERVICE.json), [shared movement template](mallard-headless-loop.js), [BTTF builder](build-bttf-headless-loop.cjs) |
| BTTF wheel assignment, revision 2 | [Packaged script](BTTF-WHEELS.js) and [logic](bttf-wheel-runner.js) |
| Mallard wheel assignment | [Notes and calibration](mallard-cab/WHEELS.md), [logic](mallard-cab/wheel-runner.js), [configuration](mallard-cab/rolling-config.json), [initial binding](mallard-cab/bind-wheels.txt), [resume](mallard-cab/resume-wheels.txt), [restore](mallard-cab/restore-wheels.txt) |
| Passenger experience | [Mallard HUD](mallard-cab/passenger-hud.js) and [installer](mallard-cab/INSTALL-PASSENGER-HUD.js). Not yet universal. |
| Junction research | [Earlier dispatcher prototype](V3-DISPATCHER-SERVER.js). Uses a local bridge; not the deployed controller. |

## Offline checks

From this directory with Node.js, no server or npm install needed:

    node test-bttf-start.cjs
    node test-bttf-wheels.cjs
    node mallard-cab/test-wheel-runner.cjs

These are mock checks, not proof of live streaming, sustained movement or correct rendering. The Mallard test uses the bundled rollback fields rather than a private snapshot. The source templates contain build placeholders. Packaged assignments contain world-specific IDs and can edit live entities. Do not paste them into a live server for diagnosis.

Private world saves, machine details, raw logs, undeployed recovery drafts and installation assets are not bundled. The legacy Mallard file-share URL was replaced with a placeholder. Historical wheel notes refer to external calibration materials. Existing BTTF assets and earlier boarding code are in the parent repository under railway/bttf.
