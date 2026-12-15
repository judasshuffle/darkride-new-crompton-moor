# Mallard wheel playback | 12 December 2026

The active animation writer is wheel-runner.js, packaged as
bind-wheels.txt for the original transition and
resume-wheels.txt for an already bound formation.
The runner on the server is in pool `mallard-wheels-dec12`, port 48125,
historical configuration. This is a live server assignment, not a startup service.
A server restart needs a fresh runner and one resume submission **after**
checking there is no running copy and the formation is active. Without a
writer the models can retain their last speed. No viewer installation is needed.

The three model server script references are deliberately empty while the
independent assignment owns playback. The original entity script server
could read the parent IDs but the replacement logged unavailable native speed
or dwell on all three models. A dedicated agent sees the active Track.
No markers, carriage entities, routes or motion fields are written.
The script resolves the three current parents every 200 ms, waits during
mixed Track bindings and writes fps only when measured speed changes or
readback needs correction. At zero speed it keeps running enabled with fps
zero so DarkRide does not reset the phase. There may be sample and network
lag while speed is changing. A lost subscription holds the last rate.

## Calibration

Multiply absolute native trainSpeed by frames per turn divided by pi times
the rolling diameter. Force zero during dwell. All distances are metres.
Blender inspection used edges crossing the tread near
0.76 m either side of centre, excluding the raised flange. The saved model
dimensions match the mesh bounds over vertices used in polygons to within
0.01 mm. Unused FBX points would incorrectly suggest a scale change.

| Wheelset | Tread diameter | Frames per turn | Frames per metre | fps at 22 m/s |
| --- | ---: | ---: | ---: | ---: |
| Three coupled drivers | 2.02054 | 60 | 9.45222 | 207.949 |
| Two front bogie axles | 0.91214 | 30 | 10.46911 | 230.320 |
| Four tender axles | 1.12988 | 30 | 8.45160 | 185.935 |
| Locomotive trailing axle | 1.05616 | 1380 / 44 | 9.45250 ideal | 207.949 shared |

The original 60-frame locomotive clip turned the trailing axle twice per
driver turn. That would give 4.54% excess tread travel. The new
animation-only FBX uses 23 driver turns and 44 trailing
turns, with about 0.003% residual ratio error from the measured diameters.
The visual mesh is unchanged. The front bogie keeps its original 60-frame
clip. The tender keeps the user-corrected mesh and original animation URL.
Source and live asset hashes are recorded in the pre-edit snapshot.

The bake expands sparse keys on the original sample grid
because the DarkRide FBX reader indexes samples directly. The
reimport test checks every driver angle, trailing angle,
60-frame repetition of both side rods and both connecting rod channels,
and 23 fundamental cycles per 1380 frames. All passed in Blender 4.5.
This confirms timing. Check crank-pin alignment and visible rolling in the viewer.

## Live verification

Readback and saved frames cover the normal segment 3
to 1 handover. Original controller PID 22883 verified 16 followers at 14:02:04
UTC with zero position discontinuity on lap 21. Model rates below are in
locomotive, front bogie, tender order. Times are UTC on 12 December.

| Time | Native m/s | Readback fps |
| --- | ---: | --- |
| 13:58:30 | 22 | 207.949 / 230.320 / 185.935 |
| 14:01:42 | 9.675 braking | 91.449 / 101.287 / 81.768 |
| 14:02:02.952 and 14:02:03.755 | 0 | 0 / 0 / 0 |
| 14:02:27 | 9.556 accelerating | 90.321 / 100.038 / 80.759 |
| 14:02:52 | 22 | 207.949 / 230.320 / 185.935 |

The log samples changes before the next edit, overrepresenting transitions.
36 of 70 samples already matched within 0.001 fps on all three models.
After the initial binding sample the largest driver rate discrepancy was
equivalent to 1.00 m/s. No claim of slip-free rendering. The observed stop
was a handover, not a passenger dwell. Visual confirmation remains open.

## Recovery

Use the runner group and current command line to identify the wheel-only
assignment before stopping just that writer. Keep the train controller running.
Submit restore-wheels.txt once on a free wheel runner.
Check the three restored animation groups against the pre-edit snapshot and
original live readback (fps 0, running false, currentFrame 0, firstFrame 0,
lastFrame 100000, loop and allowTranslation true, hold false).
All three originally used atp:/trainset-wheel-speed-20261127/wheel-sync-track-speed.js.
Never restore a whole world or Track snapshot. The old script and clips remain
in ATP. The restore passed local mock tests and has not been run live.
Use node test-wheel-runner.cjs to check the current deployment logic.
The stage, install, deploy, observe and rollback bundles belong to the earlier
entity-script trial only. Do not run them against the current assignment.
