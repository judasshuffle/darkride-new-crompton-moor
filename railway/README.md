# Fictional Mallard circuit

## Optional chimney chuffs

[chimney-chuffs-client.js](chimney-chuffs-client.js) renders a small local smoke emitter automatically for each visitor from one persistent `ParticleEffect` anchor parented to the locomotive. Its `ncmChimney` userData holds `version:1`, `enabled:true`, `locomotiveID`, `expectedLocomotiveName`, and `trackID`. It checks the model and native track, reads `trainSpeed`, and alternates short emission bursts with clear gaps. Cadence rises with speed and is capped at5.5visual puffs/second so separate puffs remain readable; this is an artistic effect rather than an exact six-exhaust-beats-per-wheel-revolution simulation. Stationary engines emit a quiet wisp. The emitter uses at most128particles, fades after3.5seconds, and trails in world space while the train moves. No audio is added. Frame-based local rendering avoids rapid network edits; it does not depend on the creator remaining online. Temporary local particles are removed on script unload. The earlier server controller is retained as an unused alternative.

The effect changes only its own emission properties. Removing that one named particle entity removes both smoke and controller; it does not alter the model, wheel script, driving controls or route. The unchanged [wispy smoke sprite](wispy-smoke.png) comes from the Darkride/High Fidelity source distribution, `interface/resources/images/wispy-smoke.png`; its [Apache 2.0 license](SMOKE-SPRITE-LICENSE.txt) is included. World-specific deployment IDs remain private.

A continuous 13.2 km circuit following Longworth Road past Delph Reservoir, Stones Bank Road, Blackburn Road, a fictional northern connector to Greens Arms Road, High Street through Chapeltown, Chapeltown Road, Bromley Cross and Darwen Road back to Blackburn Road.

The alignment is a creative railway for Darkride. Road bends are softened for rolling stock, and short bends at the northern and southern crop edges are brought inside the terrain. The terrain itself is unchanged. The profile uses a smooth upper envelope over the LiDAR surface, with embankments and viaduct supports under the raised track bed.

The gauge is 1.435 m. Railheads sit 2 m below the native driving path, matching the existing Mallard train calibration. 83 FBX sections are baked from the same native centripetal Catmull–Rom curve. The closed path uses 106 control points to fit Darkride's network property limit. Editing the path requires rebuilding these rail models.

The train models and their private deployment identifiers are not included. They are reused from the existing working installation. This directory contains only the route and generated railway geometry.

![Circuit overview](route-map.png)

Contains Environment Agency LiDAR data under the Open Government Licence v3.0 and road context © OpenStreetMap contributors under the Open Database Licence; see the [terrain attribution](../README.md#attribution).
