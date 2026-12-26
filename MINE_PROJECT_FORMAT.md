# Mine project format — M02

`src/mine/project.ts` defines schema version 1, project identity and revision, units, levels, tunnel centre lines and cross-sections, shafts, equipment, hazard placements, waypoints and route connections. X/Z are horizontal; Y is elevation. The existing mine uses illustrative scene units, not surveyed metres.

`validateMineProject`, `parseMineProject`, `serializeMineProject`, `snapshotMine` and `reviseMine` return independent validated project records. `reachableWaypoints` checks graph connectivity with specified closures, not actual clearance, collision or safety. IDs are unique within each collection; references are checked. Revisions preserve project ID and increment version.

`baseline.ts` adapts the existing tunnel layout and training graph into this format. It includes current equipment and lamp positions and three hazard focus locations. Decorative rubble and cable geometry remain renderer details. The Scenario Setup scene tree reads this baseline and can export its JSON locally.

M02 does not alter the live simulation, save format or historical records. Imported/custom projects cannot yet be run: the geometry compiler, dynamic graph migration, hazard and entity placement, replay and backup validation must be integrated before enabling custom mine drills. Shaft data is representable but does not yet imply traversable vertical movement. This is training-authoring data, not engineering or geotechnical certification.
