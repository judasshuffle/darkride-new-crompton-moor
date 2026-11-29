# Woodland and roadside hawthorn

The New Crompton Moor planting uses **Low Poly Forest Tree Pack** by **99.Miles**, available at [Sketchfab](https://skfb.ly/pJXrH), licensed under [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/).

Adaptations: combined matching trunk/branch objects; moved origins to ground level; converted to glTF with ordinary PBR materials and combined diffuse/opacity maps; varied rotation, width and height; merged planting into spatial batches. Atlas 010 represents hawthorn hedges as a visual approximation. The original creator does not endorse this adaptation.

16 reusable tree/shrub variants are listed in [kit-manifest.json](kit-manifest.json). The [woodland manifest](woodland-manifest.json) describes 403 batches containing 29,691 plants: 27,553 woodland trees, 401 scrub plants, 1,719 hawthorn bushes and 18 mapped individual trees.

Woodland follows OpenStreetMap outlines, including plantation areas west of Blackburn Road and wooded valleys and reservoir fringes. Rural roadside hedges are inferred where they do not conflict with mapped development, stone walls, water, junctions or the railway. The satellite view was used as visual reference; this is approximate scenery, not a botanical survey. No Google imagery is included.

Heights generally vary from 11.5–26 m for woodland and 1.65–2.65 m for hawthorn. Plants are grounded on LiDAR terrain. Open moor, roads, paths, buildings, water and the Mallard corridor are excluded. Batches share five RGBA textures, use alpha masking and two-sided foliage, and have no physical collisions.

![Planting overview](planting-map.png)

Contains © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under the Open Database Licence, and Environment Agency LiDAR data under the [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/).

Keep the `.gltf`, matching `.bin` and relative `textures/` layout together. Shared external images avoid a Darkride GLB importer issue with external images and reduce texture duplication. World-specific identifiers and private deployment records are excluded.
