# Lower railway checkpoint — 19 December 2026

[TRAINSET.js](./TRAINSET.js) is the exact launch script, not a hot restart. Do not run it alongside an active service. It expects the original parked track IDs, ownership and offsets and can retire empty tracks. A later world save will need fresh staging. The separate original Mallard is outside this service.

At 19:12 server time the single runner had logged 10 Mallard and 11 BTTF handovers without a recorded HOLD. Both were moving with 16 and 5 frames respectively. Bogie models existed on the server; viewer rendering was not checked. The new HUD failed its anchor check and the old HUD remained. Branch selection and siding reversal were tested offline only.

Run node signal-box/test.cjs and node signal-box/test-rider.cjs from this directory. The builder and replay additionally require the private pre-launch world export at ../backups/lower-rebuild-20261219/models.json.gz. The optional turnout extractor uses an older private export; its output is included. Do not publish world exports. The read-only loopback snapshot helper is in fleet21.
