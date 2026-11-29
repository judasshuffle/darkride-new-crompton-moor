# Fresh autumn daylight

Sky and reflection map: [Autumn Field (Pure Sky)](https://polyhaven.com/a/autumn_field_puresky), original photography by **Sergej Majboroda**, sky edit by **Jarod Guest**, from Poly Haven under [CC0](https://polyhaven.com/license).

The 2K Radiance HDR is unchanged from the published source. A tone-mapped JPEG version supplies the visible sky and reflections for compatibility with the current viewer. The static lighting preset retains the original warm autumn daylight for restoration.

The regional zone covers the terrain and railway with a margin and uses Darkride's **Cull Outside** mode while the viewer is inside it. The world-specific zone ID and private deployment records are excluded from this repository.

## Shared 30-minute day and night

[day-night.js](day-night.js) runs as a server entity script on the regional zone. A complete day and night takes 1,800 real seconds. Everyone sees the same time, calculated from a persisted epoch, so reconnecting or restarting the script does not reset the clock.

Sunlight, ambient light, sky tint, haze and bloom change gradually. The sky changes near minimum brightness at twilight. Gaslight point lights fade on at dusk and off after dawn. Lamp models and manually adjusted building positions are left alone. The cycle does not use procedural shaders.

Night sky: [open-night-sky.jpg](open-night-sky.jpg), generated with the built-in image-generation tool as a seamless equirectangular open sky with sparse stars, subtle clouds and no landscape or trees. The earlier [Moonlit Golf](https://polyhaven.com/a/moonlit_golf) panorama by **Greg Zaal**, [CC0](https://polyhaven.com/license), is retained as an unused alternative. The sky and lighting are an artistic cycle, not an astronomical or live-weather simulation.

Generation prompt: natural open autumn night sky only; seamless 360 by 180 degree equirectangular projection, sparse tiny stars, deep navy zenith, slightly lighter blue at the central horizon, quiet lower hemisphere, faint wispy clouds; no trees, land, buildings, lights, large moon, galaxy or text.

The zone's `ncmDayNight` userData supplies `version: 1`, `enabled`, `cycleSeconds`, `epochMS`, `startHour`, `daySkyURL`, `nightSkyURL`, `nightLightIntensity`, and `lightRegistryRoots`. Each group's description holds a small registry of explicit light IDs. Each light is checked for type, naming/tag and ancestry; missing or deleted trial lights are skipped and never recreated. A temporary `previewHour` can be used for inspection and must be removed for the clock to advance. Private inverse property edits preserve the static autumn preset and original gaslight settings.

[cycle-observer.js](cycle-observer.js) is an idle server script on each lamp group root. Darkride's server scripting tree retains entities with server scripts and their descendants, so the observer makes the lamps available to the shared controller without running another clock. Registries are split into small properties to fit the viewer's entity-edit packet limit.
