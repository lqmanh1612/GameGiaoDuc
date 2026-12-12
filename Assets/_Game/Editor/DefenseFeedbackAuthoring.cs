using System;
using System.IO;
using System.Linq;
using GameGiaoDuc.KnowledgeDefense;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.UI;
using TMPro;

public static class DefenseFeedbackAuthoring
{
    public const string Evidence = "production/qa/evidence/defense-audio/";
    const string Folder = "Assets/_Game/Audio/Defense/",
        Prefab = "Assets/_Game/Prefabs/UI/Arcade/DefenseFeedback.prefab";

    public static void Need(bool value, string why)
    {
        if (!value)
            throw new Exception(why);
    }

    static RectTransform Rect(string name, Transform parent)
    {
        var r = new GameObject(name, typeof(RectTransform)).GetComponent<RectTransform>();
        r.SetParent(parent, false);
        r.anchorMin = Vector2.zero;
        r.anchorMax = Vector2.one;
        r.offsetMin = r.offsetMax = Vector2.zero;
        return r;
    }

    static AudioSource Source(string name, Transform parent, bool loop)
    {
        var go = new GameObject(name, typeof(AudioSource));
        go.transform.SetParent(parent, false);
        var source = go.GetComponent<AudioSource>();
        source.playOnAwake = false;
        source.loop = loop;
        source.spatialBlend = 0;
        return source;
    }

    static AudioClip Clip(string name)
    {
        var c = AssetDatabase.LoadAssetAtPath<AudioClip>(Folder + name + ".wav");
        Need(c, "Missing sound " + name);
        return c;
    }

    [MenuItem("GameGiaoDuc/Audio/Install Defense Audio and Warning")]
    public static void Install()
    {
        Need(!EditorApplication.isPlaying, "Stop Play before authoring");
        Need(!EditorSceneManager.GetActiveScene().isDirty, "Save scene edits first");
        Directory.CreateDirectory(Evidence + "backups");
        AssetDatabase.Refresh();
        foreach (var file in Directory.GetFiles(Folder, "*.wav"))
        {
            var imp = (AudioImporter)AssetImporter.GetAtPath(file);
            var setting = imp.defaultSampleSettings;
            setting.loadType = AudioClipLoadType.DecompressOnLoad;
            setting.compressionFormat = AudioCompressionFormat.Vorbis;
            setting.quality = .8f;
            imp.defaultSampleSettings = setting;
            imp.SaveAndReimport();
        }
        foreach (var path in new[] {
            "Assets/_Game/Scenes/KnowledgeDefensePrototype.unity",
            "Assets/_Game/Scenes/LearningPath.unity"
            })
        {
            string backup = Evidence + "backups/" + Path.GetFileName(path);
            if (!File.Exists(backup))
                File.Copy(path, backup);
            EditorSceneManager.OpenScene(path);
            var screen = UnityEngine.Object.FindFirstObjectByType<KnowledgeDefenseScreen>(FindObjectsInactive.Include);
            Need(screen, "Missing screen in " + path);
            var map = screen.authored.GetComponentsInChildren<RectTransform>(true).First(r => r.name == "Battlefield");
            var feedback = screen.GetComponentInChildren<DefenseFeedback>(true);
            if (!feedback)
            {
                var root = Rect("Defense Audio and Warning", map);
                feedback = root.gameObject.AddComponent<DefenseFeedback>();
                feedback.music = Source("Map BGM", root, true);
                feedback.voices = Enumerable.Range(1, 8).Select(i => Source("SFX voice " + i, root, false)).ToArray();
                var border = Rect("Health border (non blocking)", root);
                feedback.warning = border.gameObject.AddComponent<CanvasGroup>();
                feedback.warning.alpha = 0;
                feedback.warning.interactable = false;
                feedback.warning.blocksRaycasts = false;
                for (int i = 0; i < 4; i++)
                {
                    var edge = Rect(new[] { "Top", "Bottom", "Left", "Right" }[i], border);
                    var image = edge.gameObject.AddComponent<Image>();
                    image.color = new Color32(220, 54, 65, 255);
                    image.raycastTarget = false;
                    if (i < 2)
                    {
                        edge.anchorMin = new Vector2(0, i == 0 ? 1 : 0);
                        edge.anchorMax = new Vector2(1, i == 0 ? 1 : 0);
                        edge.pivot = new Vector2(.5f, i == 0 ? 1 : 0);
                        edge.sizeDelta = new Vector2(0, 12);
                    }
                    else
                    {
                        edge.anchorMin = new Vector2(i == 2 ? 0 : 1, 0);
                        edge.anchorMax = new Vector2(i == 2 ? 0 : 1, 1);
                        edge.pivot = new Vector2(i == 2 ? 0 : 1, .5f);
                        edge.sizeDelta = new Vector2(12, 0);
                    }
                }
                var label = Rect("Low health warning text", border);
                label.anchorMin = label.anchorMax = new Vector2(.5f, 1);
                label.pivot = new Vector2(.5f, 1);
                label.anchoredPosition = new Vector2(0, -15);
                label.sizeDelta = new Vector2(600, 34);
                var text = label.gameObject.AddComponent<TextMeshProUGUI>();
                text.font = screen.theme.font;
                text.text = "THƯ VIỆN ĐANG NGUY HIỂM";
                text.fontSize = 23;
                text.fontStyle = FontStyles.Bold;
                text.color = new Color32(171, 25, 43, 255);
                text.alignment = TextAlignmentOptions.Center;
                text.raycastTarget = false;
                var button = Rect("Effects toggle", root);
                button.anchorMin = button.anchorMax = new Vector2(0, 1);
                button.pivot = new Vector2(0, 1);
                button.anchoredPosition = new Vector2(696, 164);
                button.sizeDelta = new Vector2(250, 48);
                var bg = button.gameObject.AddComponent<Image>();
                bg.color = new Color32(15, 107, 113, 255);
                bg.sprite = screen.theme.rounded;
                bg.type = Image.Type.Sliced;
                feedback.effectsToggle = button.gameObject.AddComponent<Button>();
                feedback.effectsToggle.targetGraphic = bg;
                var caption = Rect("Label", button);
                feedback.effectsLabel = caption.gameObject.AddComponent<TextMeshProUGUI>();
                feedback.effectsLabel.font = screen.theme.font;
                feedback.effectsLabel.fontSize = 21;
                feedback.effectsLabel.color = Color.white;
                feedback.effectsLabel.alignment = TextAlignmentOptions.Center;
                feedback.effectsLabel.text = "Hiệu ứng: bật";
                feedback.effectsLabel.raycastTarget = false;
            }
            feedback.selectionMusic = Clip("bgm-selection");
            feedback.healthLoss = Clip("health-loss");
            // Keep the whole presentation prefab outside Battlefield's RectMask2D:
            // its border still follows the field, while the HUD toggle is above it.
            var feedbackRect = (RectTransform)feedback.transform;
            feedbackRect.SetParent(map.parent, false);
            feedbackRect.anchorMin = map.anchorMin;
            feedbackRect.anchorMax = map.anchorMax;
            feedbackRect.pivot = map.pivot;
            feedbackRect.anchoredPosition = map.anchoredPosition;
            feedbackRect.sizeDelta = map.sizeDelta;
            feedbackRect.localRotation = map.localRotation;
            feedbackRect.localScale = map.localScale;
            feedback.maps = new[] {
                "meadow",
                "desert",
                "crystal"
                }.Select(id => new DefenseFeedback.MapMusic { id = id, clip = Clip("bgm-" + id) }).ToArray();
            feedback.owls = new[] {
                "arrow",
                "frost",
                "bomb",
                "storm",
                "sentinel",
                "ember"
                }.Select(id => new DefenseFeedback.OwlSound
                {
                    id = id,
                    shot = Clip(id + "-shot"),
                    impact = Clip(id + "-impact")
                }).ToArray();
            screen.feedback = feedback;
            if (path.Contains("Prototype")
                && UnityEngine.Object.FindObjectsByType<AudioListener>(
                    FindObjectsInactive.Include,
                    FindObjectsSortMode.None).Length == 0)
                screen.gameObject.AddComponent<AudioListener>();
            PrefabUtility.SaveAsPrefabAssetAndConnect(feedback.gameObject, Prefab, InteractionMode.AutomatedAction);
            EditorSceneManager.MarkSceneDirty(EditorSceneManager.GetActiveScene());
            EditorSceneManager.SaveScene(EditorSceneManager.GetActiveScene());
            Check(screen);
        }
        AssetDatabase.SaveAssets();
        File.WriteAllText(
            Evidence + "authoring.txt",
            "PASS standalone + unified scenes: four BGM, six owl shot/impact pairs, damage; 8 voices; non-blocking border; authored Inspector references\n"
                + DateTime.UtcNow.ToString("o"));
    }

    public static void Check(KnowledgeDefenseScreen screen)
    {
        var f = screen.feedback;
        Need(f && f.music && f.music.loop && !f.music.playOnAwake, "Missing/non looping BGM source");
        Need(
            f.voices.Length == 8 && f.voices.All(v => v && !v.loop && !v.playOnAwake && v.spatialBlend == 0),
            "Invalid SFX pool");
        Need(
            f.warning
                && !f.warning.blocksRaycasts
                && !f.warning.interactable
                && f.warning.GetComponentsInChildren<Image>(true).All(i => !i.raycastTarget),
            "Border blocks controls");
        Need(
            f.maps.Length == 3 && f.owls.Length == 6 && f.effectsToggle && f.effectsLabel,
            "Missing authored bindings");
        Need(!f.effectsToggle.GetComponentInParent<RectMask2D>(), "HUD effects toggle is clipped by map mask");
        foreach (var clip in new[] {
            f.selectionMusic,
            f.healthLoss
            }.Concat(f.maps.Select(m => m.clip)).Concat(f.owls.SelectMany(o => new[] { o.shot, o.impact })))
        {
            Need(clip, "Missing cue");
            clip.LoadAudioData();
            var values = new float[clip.samples * clip.channels];
            Need(
                clip.GetData(values, 0) && values.Any(x => Mathf.Abs(x) > .01f) && values.All(x => Mathf.Abs(x) < .99f),
                "Silent/clipped cue " + clip.name);
        }
    }
}
