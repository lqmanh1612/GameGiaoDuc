using System;
using System.IO;
using System.Linq;
using System.Collections.Generic;
using GameGiaoDuc.Learning;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.UI;

public static class InteractionHighlightAuthoring
{
    public const string Evidence = "production/qa/evidence/interaction-highlight/";
    public static readonly string[] Scenes = {
        "Assets/_Game/Scenes/KnowledgeDefensePrototype.unity",
        "Assets/_Game/Scenes/MonsterBrawlPrototype.unity",
        "Assets/_Game/Scenes/LearningPath.unity"
        };
    static HashSet<Sprite> circles;

    public static void Need(bool value, string why)
    {
        if (!value)
            throw new Exception(why);
    }

    static void Backup(string path)
    {
        string target = Evidence + "backups/" + path;
        Directory.CreateDirectory(Path.GetDirectoryName(target));
        if (!File.Exists(target))
            File.Copy(path, target);
    }

    static int Add(GameObject root)
    {
        int count = 0;
        foreach (var control in root.GetComponentsInChildren<Selectable>(true))
        {
            if (control.GetComponent<InteractionHighlight>())
                continue;
            var r = control.GetComponent<RectTransform>();
            if (!r)
                continue;
            // Capture artist layout before adding the child; never rewrite geometry.
            var position = r.anchoredPosition;
            var size = r.sizeDelta;
            var scale = r.localScale;
            var go = new GameObject(
                "Interaction highlight",
                typeof(RectTransform),
                typeof(CanvasRenderer),
                typeof(LayoutElement),
                typeof(InteractionFrame));
            var frame = go.GetComponent<InteractionFrame>();
            var rect = (RectTransform)go.transform;
            rect.SetParent(control.transform, false);
            rect.anchorMin = Vector2.zero;
            rect.anchorMax = Vector2.one;
            rect.offsetMin = rect.offsetMax = Vector2.zero;
            go.GetComponent<LayoutElement>().ignoreLayout = true;
            frame.raycastTarget = false;
            frame.color = new Color32(255, 207, 76, 255);
            frame.enabled = false;
            var image = control.targetGraphic as Image;
            frame.ellipse = image
                && image.sprite
                && (circles.Contains(image.sprite)
                    || image.sprite.name.IndexOf("circle", StringComparison.OrdinalIgnoreCase) >= 0);
            var highlight = control.gameObject.AddComponent<InteractionHighlight>();
            highlight.control = control;
            highlight.frame = frame;
            Need(
                r.anchoredPosition == position && r.sizeDelta == size && r.localScale == scale,
                "Layout changed " + control.name);
            count++;
        }
        return count;
    }

    static string AudioReferences(GameObject root)
    {
        var result = new List<string>();
        foreach (var component in root.GetComponentsInChildren<MonoBehaviour>(true))
        {
            if (!component)
                continue;
            var so = new SerializedObject(component);
            var p = so.GetIterator();
            while (p.Next(true))
                if (p.propertyType == SerializedPropertyType.ObjectReference && p.objectReferenceValue is AudioClip)
                    result.Add(
                        component.GetType().Name
                            + "/"
                            + component.name
                            + "/"
                            + p.propertyPath
                            + "="
                            + AssetDatabase.GetAssetPath(p.objectReferenceValue));
        }
        return string.Join("\n", result.OrderBy(x => x));
    }

    [MenuItem("GameGiaoDuc/UI/Install Interaction Highlights")]
    public static void Install()
    {
        Need(!EditorApplication.isPlaying, "Stop Play first");
        Need(!EditorSceneManager.GetActiveScene().isDirty, "Save artist edits first");
        Directory.CreateDirectory(Evidence);
        AssetDatabase.Refresh();
        circles = AssetDatabase.FindAssets("t:LearningTheme")
            .Select(g => AssetDatabase.LoadAssetAtPath<LearningTheme>(AssetDatabase.GUIDToAssetPath(g)))
            .Where(t => t && t.circle)
            .Select(t => t.circle)
            .ToHashSet();
        int added = 0;
        var report = new List<string>();
        foreach (var path in AssetDatabase.FindAssets("t:Prefab", new[] { "Assets/_Game/Prefabs" })
            .Select(AssetDatabase.GUIDToAssetPath)
            .OrderBy(p => p))
        {
            Backup(path);
            var root = PrefabUtility.LoadPrefabContents(path);
            try
            {
                int n = Add(root);
                if (n > 0)
                    PrefabUtility.SaveAsPrefabAsset(root, path);
                added += n;
                report.Add(path + " added=" + n);
            }
            finally
            {
                PrefabUtility.UnloadPrefabContents(root);
            }
        }
        foreach (var path in Scenes)
        {
            Backup(path);
            var scene = EditorSceneManager.OpenScene(path);
            var roots = scene.GetRootGameObjects();
            string before = string.Join("\n", roots.Select(AudioReferences));
            int n = 0;
            foreach (var root in roots)
                n += Add(root);
            Need(before == string.Join("\n", roots.Select(AudioReferences)), "Audio assignments changed in " + path);
            if (n > 0)
            {
                EditorSceneManager.MarkSceneDirty(scene);
                EditorSceneManager.SaveScene(scene);
            }
            foreach (var root in roots)
                Check(root);
            added += n;
            report.Add(path + " added=" + n + " audio references preserved");
        }
        AssetDatabase.SaveAssets();
        report.Add(
            "PASS added="
                + added
                + "; current artist layout/audio preserved; nonblocking frames; disabled by default\n"
                + DateTime.UtcNow.ToString("o"));
        File.WriteAllLines(Evidence + "authoring.txt", report);
    }

    public static void Check(GameObject root)
    {
        foreach (var c in root.GetComponentsInChildren<Selectable>(true))
        {
            var h = c.GetComponent<InteractionHighlight>();
            Need(h && h.control == c && h.frame, "Missing highlight " + c.name);
            Need(
                !h.frame.raycastTarget && h.frame.GetComponent<LayoutElement>().ignoreLayout,
                "Frame blocks click/layout " + c.name);
        }
    }
}
