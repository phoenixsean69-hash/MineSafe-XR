# MineSafe XR world baseline (W01/W02)

The current scene is a fictional training layout, not a surveyed mine or validated digital twin. Design reference images are conceptual only; dimensions printed in them are not engineering data.

## Coordinate convention

- X and Z: horizontal mine plan. Y: elevation; the trainee floor is Y=0.
- Existing scene units are preserved. No rescaling of the route graph or walking speed.
- The authoritative route graph remains in src/system/types.ts (NODES and EDGES).
- The world layout module describes the three existing floor envelopes; floor coverage checks are not physical collision or geotechnical certification.

## Modules

- MineScene.tsx: stable public canvas wrapper used by Drill, Setup and Debrief.
- world/MineWorld.tsx: scene composition and guidance overlays.
- world/environment.tsx: tunnel sections, frames, ducts, lamps, rocks.
- world/entities.tsx: worker, loader and refuge geometry.
- world/hazards.tsx: fire, rockfall and ventilation visuals.
- world/routes.tsx: existing fallback guidance and route markers.
- world/layout.ts: existing tunnel dimensions and layout.
- world/useMineCamera.ts: existing framing, route focus and camera targets.
- world/sceneTypes.ts: unchanged public scene props; labelFont.ts: bundled font URL.

## Target design

Semi-realistic industrial cutaway, with clear route continuity, recognizable equipment, optimized geometry and locally bundled assets. Future camera views: perspective, top, front, side and isometric orthographic; later first-person. Orthographic views will require an actual orthographic projection and camera-controller support, not merely camera rotation.

W02 deliberately preserves visuals, hazards, playback and interaction. W03 will replace geological geometry and address junction openings; W04 onward equipment, characters, lighting and hazard effects. Performance and visual fidelity require local WebGL checks.

## W03 - Geological cutaway

Deterministic faceted rock bands, camera-facing wall cutaway, steel arch geometry and floor at Y=0. Refuge drift extends west to x=-2 to provide route clearance; all training nodes and edges are unchanged. World grid lies below the new foundation. Dimensions and support shapes are visual training geometry, not surveyed or structurally validated. Equipment and hazard assets are unchanged.

## Integrated world upgrade

Procedural LHD, refuge, animated PPE worker, segmented ventilation, visual fire/smoke, rockfall and fan failure. Perspective, isometric, top, front and side (orthographic except perspective), and trainee eye-level inspection. Movement is still exclusively through the exercise waypoint graph. Performance and Detail profiles control shadows, environment and pixel ratio. Models and effects are fictional visual training representations, not measured geometry or physically validated hazard models. Runtime GPU performance and training integration must be checked on the target workstation.
