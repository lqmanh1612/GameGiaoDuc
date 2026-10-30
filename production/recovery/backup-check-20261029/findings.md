# Backup inspection — 2026-10-29

Latest Unity scene backup found in the searched C:/GameTTS workspace:
Temp/__Backupscenes/0.backup, 16304 bytes, modified 20:11:54 local.
Binary Unity serialized scene, not a text YAML scene or database dump.
Preserved as scene-0-201154.backup; SHA256 matches original:
96133B97926049C2EAB5C674DFB9D4A8F7A13C18C56A52FD50A95AA5DF1B3CDC.

Readable embedded strings identify VerticalSlice and
Assembly-CSharp::GameGiaoDuc.Slice.VerticalSliceClient, not LearningPath.
Library/LastSceneManagerSetup.txt also identifies
Assets/_Game/Scenes/VerticalSlice.unity as the active scene.
This supports the possibility that the old slice scene was opened; it does not
prove any particular unsaved edits have been recovered.

The newer game scene still exists at Assets/_Game/Scenes/LearningPath.unity,
13050 bytes, last saved 04:37:54 local on 2026-10-29. Its current contents were
also preserved as LearningPath-current.unity outside Assets to avoid import.
LearningPath scripts remain present. No scene overwritten, opened, re-saved or
restored during inspection; no database changes or Editor restart performed.

No full-project zip/7z or PostgreSQL dump was found by filename search under
C:/GameTTS (package documentation/source files named Backup are not game backups).
Locations outside that workspace were not searched. If the missing save means
learner progress rather than Editor work, inspect PostgreSQL/account/server
configuration separately; the scene backup does not contain player history.

Follow-up after user confirmed scene/source issue:
MCP verified active VerticalSlice was clean (isDirty=false). Loaded existing
Assets/_Game/Scenes/LearningPath.unity without overwriting either scene.
Verified active LearningPath clean, rootCount=4, with Main Camera, Main Light,
EventSystem and LearningPathView/LearningPathController components.
UI is constructed at runtime by controller.Start -> view.Initialize; no Canvas
children in Edit Mode is expected for this implementation. This check does not
establish that any additional unsaved user edits were recovered from the backup.
EditorBuildSettings currently lists SampleScene; custom Learning Path build
helpers explicitly select LearningPath. No build settings changed in recovery.
