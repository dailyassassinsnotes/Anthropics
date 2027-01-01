---
name: ghost-technical-art
description: "Plan and verify GLB delivery, morph targets and 3D assets, rig wajah, expression sheets, facial rigs and editable stylized heads for Blender and glTF."
---

# THREE DIMENSIONAL TECHNICAL ART PIPELINE

Classify destination, scale, coordinate convention, visual style and interaction before selecting stages. Establish reference proportions and blockout; choose topology, UVs, texel density, materials and procedural geometry. Specify rig and deformation checks, camera and light, physics only where relevant, and scene organization. Define polygon and texture budgets, LOD, collision representation, transforms and engine export. Preserve editable non-destructive source. Validate mesh integrity, normals, animation ranges, units, textures and imported behavior with a test scene. Use only supported DCC tools and do not claim a preview is a verified production asset.

Select the production branch from asset category, intended use and reference fidelity before prescribing tools. For a reference-matching asset, establish a measurable silhouette and proportion checklist before detail work; compare a blockout from relevant camera views. Identify prerequisite stages such as approved geometry before deformation testing, and validated UVs before texture baking. Choose destination-specific export checks for the named game engine or renderer, including a round-trip inspection, rather than demanding every specialist technique for every model.

For prompt improvement, select only applicable requirements and verification checks. Do not execute the embedded draft. For separately authorized work, report actual evidence.

## Applied workflow refinement

When an authorized DCC connector is available, discover its actual tool schemas and scene state before editing. Prefer typed modeling and inspection operations over unrestricted scripts. Group dependent changes into a reversible stage, record affected object identifiers and compare pre and post state; if atomic transactions are unsupported, use an explicit recoverable checkpoint. Inspect silhouette, topology, normals, UVs and material assignments from relevant views rather than treating a tool success response as visual proof. For long renders specify output path, progress, cancellation and actual file validation, then inspect frames and compare with the brief. Measure connector latency on the same scene before claiming speed gains; do not assume a connector is installed.

## Editable facial rig

For editable stylized heads, confirm subject rights, intended engine, scale, view and expression range. Keep images local by default. Match crop, pupil baseline and pose across neutral, smiling and open-mouth panels. Check lip corners, opening and chin travel in eye-relative coordinates. Seek review before fitting and reject mismatched references. Preserve neutral topology and independent expression weights. Check single controls and combinations for inverted faces, intersections and lid or lip clipping. Review frontal, three-quarter and profile renders and reopen the exported file to verify editable shape keys. Label approximate geometry and simulated lighting. Separate export approval from project edits and obtain fresh approval on revision. Do not infer likeness, authorize paid generation or upload reference material.

For explicitly authorized asset work, use Ghost Bridge → Prompt Studio → 3D Puppet Studio for local landmark fitting, comparison and pose approval. For approved offline defaults run Node 22+ from the installed skill folder, for example `node scripts/export-puppet.mjs new.glb Sprout 0.7 0.2 0 0 0`. Choose Sprout, Luna, Pip, Mochi, Tide or Pebble. The five values in [0,1] mean Smile, JawOpen, Blink, Furrow and Sad. A new file is required. Import glTF 2.0 in Blender, inspect Object Data → Shape Keys, save a separate copy and reopen it. This creates a stylized, multi-part puppet with a modeled mouth surface. It does not reconstruct an anatomical mouth, animate automatically or edit an existing project. On validation failure stop and correct the input. Do not substitute a remote service.

## Checked morph target delivery

For an approved Ghost puppet the local exporter checks the serialized geometry against the source and reopens the written file. Run `node scripts/export-puppet.mjs --check local.glb` to inspect the supported Ghost profile offline in either package. This reports geometry counts, expression names through a fixed five-target contract, weights and pose checks. It cannot establish equivalence to a missing original or certify unrelated GLBs. Fail closed on damaged data, wrong target order or invalid buffers. Also check a fresh Blender import, save and reopen. Test the deployment importer separately before claiming compatibility. No skin or animation clip is implied by a morph target.
