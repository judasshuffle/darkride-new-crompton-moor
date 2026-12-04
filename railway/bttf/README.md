# BTTF train

The BTTF train uses its own platform sign and seat allocator; Mallard is unchanged.
On 4 December 2026 the owner confirmed boarding, riding, exiting and reboarding.
The cab position was subsequently set to the confirmed location; a fresh reboard
with that revised default has not yet been separately verified.

The three boarding scripts in `boarding/` are the deployed versions. The sign runs
`atp:/new-crompton-moor/bttf-boarding-20261204-v2/board-sign.js`, which creates a
local rider entity using `atp:/new-crompton-moor/bttf-boarding-20261204-v2/ride-entity.js`.
The sign's server script is `atp:/new-crompton-moor/bttf-boarding-20261204-v3/seat-server.js`.
The server reported running after installation. The BTTF sign and locomotive are
independent of Mallard's sign and allocation scripts. The current BTTF allocator
supports one rider; simultaneous visitors have not been tested.

`assets/` holds the exported models, textures and wheel script. Blender projects
are stored using Git LFS. World snapshots and local bridge commands are excluded.
