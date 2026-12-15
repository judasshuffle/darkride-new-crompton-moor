# Darkride Trainset: place a train on a connected railway and let it run

**Engineering handover for Caity · New Crompton Moor · 15 December 2026 · World server 1.1.5.2**

**The request:** Make adding a train easy without making the railway simple. I want to lay more track, connect loops, add points, sidings, stations and turntables, then put a train on the rails and have it work. Adding train number twenty should be the same operation as adding train number two. It should not take three days, a new script, a server terminal or another round of AI credits.

**Decision needed from Caity:** What should Darkride handle natively, and what can one reusable railway service handle? Please start with reliable movement of a complete train across connected track and safe sharing of junctions. The immediate bug below is a reproducible starting scenario, not the whole request.

## What an operator should be able to do

1. **Build a network.** Connect and extend multiple loops, branches and dead ends. Add points (switches), passing loops, sidings for parking, and turntables for turning engines or selecting depot roads. Existing services should not need rewriting as the layout grows.
2. **Place a train.** Drop a prepared train onto a rail. Detect the track and direction, align the wheels, and register the locomotive, tender, bogies and carriages as one train. If two tracks are plausible, highlight the choices rather than guessing. Define wheel spacing, animations and boarding positions once per model, not per placement.
3. **Run or park.** On an automatic line, pick up the route and depart when clear. Allow a route or destination override. A train deliberately parked in a siding stays parked until dispatched. A turntable only releases a train when aligned and locked to the selected road.
4. **Share the railway.** Trains must slow or wait before occupied track, conflicting points or an opposing movement on a single line. Keep the route locked until the last vehicle clears it. A stopped train still occupies track. Missing information means wait, not assume clear. Show the operator what each train is waiting for.
5. **Carry passengers.** One station HUD appears automatically, shows the next actual service and destination, offers Board during a valid stop, follows the boarded train and offers Leave at a platform. Use the later Mallard walk-on approach, not mandatory seat reservations. Lower Chapeltown and Manchester Town Hall are the initial examples.
6. **Keep running unattended.** No logged-in viewer required. After a restart, recover each train's location, route, parked/running state and occupied track before allowing movement. One failed train should not stop unrelated services or require a second controller to be launched blindly.

## Why the current approach does not scale

Our workaround treats sections of railway as disposable movement controllers. For each handoff a script stops the train, creates another Track, rebinds every moving frame by UUID and offset, verifies the formation, then retires the previous owned Track. The visible train models are children of those frames. A separate agent reads speed to drive wheel animation.

For just two trains we ended up managing four server runner roles, separate ports and pools, hardcoded entity lists, viewer-console commands, SSH and saved-world inspections. A runner process can exist without a connected assignment. A connected assignment can exist without visible animation. A stale viewer can contradict the saved world. The operator has no single reliable answer to “where is my train and why is it stopped?”

A single closed loop was considered **offline only**. It is not the solution: even if the current circuit fits, it removes the very problem we need to solve — choosing routes through an expanding network. Existing approach cubes such as “J01 - stop from J03” and “J01 - Mallard stop (from J07)” express intended routing decisions. Preserve that information; automatic junction selection and collision protection have not been demonstrated.

## Priority update: bogies missing on BOTH trains

Judas subsequently observed missing bogies on Mallard too. Treat this as a cross-train rendering or formation issue until isolated, not a BTTF-only asset problem. Mallard was the working reference, not a confirmed healthy control. No corresponding Mallard frame/model snapshot has yet been taken for this incident. A shared cause is possible, not proven.

First compare the same bogie model UUID, parent frame, local transform, world position and current Track on the server and in two viewers at the same time. Check before and after a handoff and on approach from outside streaming range. Distinguish a missing model, a stale parent transform and a stopped animation. Preserve both trains for inspection rather than replacing models or restarting services.

## What we tried and what happened

- **Mallard:** Existing automatic motion and independent speed-linked wheel playback are the working reference. The owner reported it running. No Mallard edits were intended; the later bogie regression remains unresolved. Its passenger HUD boarded successfully at Lower Chapeltown; leaving at Manchester Town Hall was not confirmed.
- **14 December — BTTF controlled transfer:** All five frames transferred from section 1 to 2, retaining their offsets. Maximum measured shift was 2 mm. BTTF moved another 10 m under power and was deliberately stopped. This proved one transfer, not sustained service.
- **15 December — automatic running:** Adapted Mallard's controller for BTTF. The job initially queued because the existing agent runners were assigned to Mallard pools. An additional runner picked it up. Actual speed reached 22 m/s. The controller recorded one lap and returned to section 2 after three handoffs. This did not prove collision-free shared operation.
- **Animation:** Adapted Mallard's wheel runner. Version 1 needed all seven animated models together. Version 2 checked each independently and was connected on port 48127. At an observed 20.63 m/s the unlocked locomotive model reported playback off and 0 FPS instead of about 299 FPS. The saved world also showed all four wheel clips at zero; the other three clips were set to 24 FPS. Dispatch logs confirmed assignment delivery, not successful animation writes.
- **Apparent detached bogie:** The viewer initially returned no bogie children, then showed the rear tender bogie alone near the join. The server save contained all five frames and eight models, with the expected parent IDs. All five frames were together on the same Track at the stop. The isolated visual is real; deletion or a split formation is not established. Do not recreate the bogies from that symptom.
- **Second section 2 → 3 attempt:** The controller reported **HOLD: timeout: verify stopped source overlap segment 2**. The locomotive was about 8 cm from the intended join. The 15-second check required zero requested and actual speed, valid bindings/offsets/poses and low frame velocities. We did not capture which condition failed during that interval. Later zero speeds do not answer that question.

## Last observed state — not a live status check

BTTF was stopped **before transfer** at section 2, point 89. Requested and actual speed were zero, reverse was false and about 721 seconds of the 900-second handoff dwell remained at readback. The 900 seconds are a scripted transfer hold, not a passenger stop. The viewer marker still said ARMED when the save showed HOLD. Recheck current ownership and binding before recovery.

| Reference | Last known value |
|---|---|
| BTTF locomotive frame | 16658665-13e8-44e1-9c80-04720bc040c2 |
| BTTF control marker | 5729d3b9-5369-4a46-9f56-60c8ae92a652 |
| Stopped source Track | 497378fa-e869-477b-b04a-612bf1b88603 |
| Controller / Track label | bttf-headless-mxohzlt8 / segment 2 / 3 |
| BTTF motion / wheels | 48126 unpooled / 48127 bttf-wheels-dec15 |
| Mallard motion / wheels | 48123 mallard-continuous-dec11 / 48125 mallard-wheels-dec12 |

The original BTTF startup script expects a different parked position and Track. **Do not rerun it as a resume command.** A local recovery draft exists but was not deployed or validated in-world. No server restart, duplicate assignment or live layout rebuild is needed to review this issue.

## Suggested first engineering test

On a test layout, connect two loops through a junction with a siding. Place two copies of the same prepared train without editing code. Send them towards a conflicting route, park one, then dispatch it again. Repeat with a different locomotive and a longer formation. Observe from a freshly connected viewer as well as the server.

- Verify every vehicle follows the selected route, including when the locomotive has crossed the points but the rear bogie has not. No jump, stranded child model or premature release of the junction.
- Verify speed-linked wheels through acceleration, dwell, departure and section changes. Keep independent mechanical clips at their intended rates.
- Simulate delayed entity data and a service restart. Require a safe stop, a specific reason identifying the failed check and vehicle, and a supported resume without rebuilding the train.
- Add another branch and a third train using only placement/configuration. No new JavaScript, per-train runner, port allocation, SSH command or AI session. Exercise a turntable and confirm that a parked train remains parked.
- Demonstrate the station HUD selecting the correct arriving train when the service order changes. Record how many trains the test actually sustained rather than assuming a capacity.

**Success means the operator builds and plays with a railway. The complexity belongs in the reusable trainset, not in the procedure for adding each train.**

## Local engineering references

These links are for the project checkout; the brief above stands alone.

- [BTTF formation and route](./BTTF-KEEPER-SERVICE.json)
- [Mallard motion template](./mallard-headless-loop.js) · [BTTF controller builder](./build-bttf-headless-loop.cjs) · [BTTF deployed motion source](./BTTF-HEADLESS-CONTINUOUS.js)
- [Mallard wheel logic](./mallard-cab/wheel-runner.js) · [BTTF wheel logic](./bttf-wheel-runner.js) · [BTTF animation assignment](./BTTF-WHEELS.js)
- [Passenger HUD](./mallard-cab/passenger-hud.js)
