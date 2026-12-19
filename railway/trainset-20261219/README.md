# Lower railway checkpoint — 19 December 2026

[TRAINSET.js](./TRAINSET.js) is the exact launch script, not a hot restart. Do not run it alongside an active service. It expects the original parked track IDs, ownership and offsets and can retire empty tracks. A later world save will need fresh staging. The separate original Mallard is outside this service.

At 19:12 server time the single runner had logged 10 Mallard and 11 BTTF handovers without a recorded HOLD. Both were moving with 16 and 5 frames respectively. Bogie models existed on the server; viewer rendering was not checked. The new HUD failed its anchor check and the old HUD remained. Branch selection and siding reversal were tested offline only.

Run node signal-box/test.cjs and node signal-box/test-rider.cjs from this directory. The builder and replay additionally require the private pre-launch world export at ../backups/lower-rebuild-20261219/models.json.gz. The optional turnout extractor uses an older private export; its output is included. Do not publish world exports. The read-only loopback snapshot helper is in fleet21.

## Evening checkpoint: cab, departures and visibility

The first paragraph describes the launch version at commit 2d80de5. The controller in this revision additionally refreshes the BTTF locomotive model after 12 metres of travel. This integrated change passed offline replay but **was not deployed to the running service**. Do not rerun the launch script on a moving railway.

- Live: the combined cab and boards installer added nine solid collision boxes, a moving cab floor and departure boards at lower Chapeltown and Manchester Town Hall. The separate cab-only installer is an alternative, not a second step.
- Live: the single-HUD patch updated both boards and restricted the old Mallard panel to riders. It targets the installed floor ID and original script hashes, not a fresh installation. Arrival times are estimates. Judas saw the BTTF estimate and travelled aboard the cab.
- The body was missing despite the moving floor. Judas confirmed it reappeared after the temporary [body refresh](./REFRESH-BTTF-BODY.js). That diagnostic is limited to this run and ends automatically. Long-term visibility is not yet verified.
- Offline checks: run node signal-box/test-cab.cjs, node signal-box/test-boards.cjs and node signal-box/single-hud.cjs. The latter two regenerate installer files. These files are historical deployment records, not automatic restart scripts.

## Bogie visibility checkpoint

Judas confirmed the missing BTTF bogies reappeared with the [live companion](./REFRESH-LOWER-MODELS.js). It supplements only the December 19 service IDs, refreshing 14 models not already covered by that controller. Do not start a duplicate.

The integrated controller now covers all 25 lower railway models (8 BTTF, 17 Mallard), including bodies nested under carriage floors. It was tested offline, not deployed. The original high-level Mallard is excluded. The existing launch and restart caveats still apply. Run node signal-box/test-shells.cjs with the same private snapshot as the replay test.
