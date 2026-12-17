# Fleet20 — 17 December 2026

[FLEET-BOTH.js](FLEET-BOTH.js) is the combined movement script loaded into the fleet20 runner. Both locomotives moved after handoff with 16 Mallard and 5 BTTF frames. A full uninterrupted circuit was not yet verified at this checkpoint.

**Archive, not a restart recipe.** The recovery scripts depend on historical stopped tracks and control markers. Do not replay them alongside live controllers. The dashboard assignment does not survive a server restart. The generic RAILWAY-SERVER.js build is not a hot replacement.

The movement controller leaves visuals to separate scripts. BOGIES.js, TRAIN-VISUALS.js and BTTF-WHEELS.js are included for reference. Boarding runs separately. The marvin folder contains only a frame manifest.

To reproduce the controller and run the offline tests, from this directory in PowerShell:

~~~powershell
Set-Location notecards
foreach ($name in 'build','junction','resume-fleet','mallard-stationary','both') {
    node "$name.cjs"
    if ($LASTEXITCODE) { throw $name }
}
Get-ChildItem test*.cjs | ForEach-Object {
    node $_.FullName
    if ($LASTEXITCODE) { throw $_.Name }
}
~~~

Original FLEET-BOTH.js SHA-256: FAD7B3ABAEDCA4F61E215BEE97FDADCB4DB205C7B0CC548BAF0BD4BF77F54A1B
