using System;
using System.IO;
using System.Linq;
using TMPro;
using UnityEngine;
using UnityEngine.UI;
using UnityEngine.TextCore.LowLevel;
using UnityEngine.EventSystems;
using UnityEngine.InputSystem.UI;
using UnityEditor;
using UnityEditor.SceneManagement;
using GameGiaoDuc.Learning;

public static class LearningPathBuild
{
    private const string Scene = "Assets/_Game/Scenes/LearningPath.unity";
    private const string ThemePath = "Assets/_Game/UI/LearningTheme.asset";

    [MenuItem("GameGiaoDuc/Learning Path/Prepare Scene")]
    public static void Prepare()
    {
        if (AssetDatabase.LoadAssetAtPath<LearningUiCatalog>("Assets/_Game/Prefabs/UI/Screens/LearningUiCatalog.asset"))
        {
            Debug.Log(
                "Prefab UI already configured. Edit screen prefabs directly; Prepare will not overwrite authored UI.");
            return;
        }
        Directory.CreateDirectory("Assets/_Game/UI/Fonts");
        Directory.CreateDirectory("Assets/_Game/Prefabs/UI");
        Directory.CreateDirectory("Assets/_Game/Scenes");
        if (!File.Exists("Assets/TextMesh Pro/Fonts/LiberationSans.ttf"))
        {
            var package = Directory.GetFiles(
                "Library/PackageCache",
                "TMP Essential Resources.unitypackage",
                SearchOption.AllDirectories).Single();
            AssetDatabase.ImportPackage(package, false);
        }
        var theme = AssetDatabase.LoadAssetAtPath<LearningTheme>(ThemePath);
        if (theme == null)
        {
            theme = ScriptableObject.CreateInstance<LearningTheme>();
            AssetDatabase.CreateAsset(theme, ThemePath);
        }
        if (theme.font == null)
        {
            var source = AssetDatabase.LoadAssetAtPath<Font>("Assets/TextMesh Pro/Fonts/LiberationSans.ttf");
            if (source == null)
                throw new InvalidOperationException(
                    "TMP resources importing; rerun Prepare Scene after import completes.");
            var font = TMP_FontAsset.CreateFontAsset(
                source,
                48,
                5,
                GlyphRenderMode.SDFAA,
                2048,
                2048,
                AtlasPopulationMode.Dynamic,
                true);
            font.name = "LearningSans";
            string characters = new string(
                Enumerable.Range(32, 352).Concat(Enumerable.Range(0x1e00, 256)).Select(i => (char)i).ToArray())
                + "→…°";
            font.TryAddCharacters(characters, out string missing);
            AssetDatabase.CreateAsset(font, "Assets/_Game/UI/Fonts/LearningSans.asset");
            AssetDatabase.AddObjectToAsset(font.material, font);
            foreach (var texture in font.atlasTextures)
                AssetDatabase.AddObjectToAsset(texture, font);
            theme.font = font;
            Debug.Log("LP_FONT_READY missingGlyphs=" + missing.Length);
        }
        theme.rounded = Shape("Rounded", 0);
        theme.circle = Shape("Circle", 1);
        theme.star = Shape("Star", 2);
        EditorUtility.SetDirty(theme);
        AssetDatabase.SaveAssets();
        var temp = new GameObject("UI Templates", typeof(RectTransform));
        var node = UiKit.Button(temp.transform, "1", 0, 0, 96, 96, theme, null);
        node.image.sprite = theme.circle;
        node.image.type = Image.Type.Simple;
        var nodePrefab = PrefabUtility.SaveAsPrefabAsset(
            node.gameObject,
            "Assets/_Game/Prefabs/UI/LevelNode.prefab").GetComponent<Button>();
        var answer = UiKit.Button(temp.transform, "Đáp án", 0, 0, 584, 80, theme, null, Color.white);
        answer.GetComponentInChildren<TextMeshProUGUI>().color = theme.ink;
        var answerPrefab = PrefabUtility.SaveAsPrefabAsset(
            answer.gameObject,
            "Assets/_Game/Prefabs/UI/AnswerButton.prefab").GetComponent<Button>();
        UnityEngine.Object.DestroyImmediate(temp);
        if (File.Exists(Scene))
            EditorSceneManager.OpenScene(Scene);
        else
        {
            EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
            var camera = new GameObject("Main Camera").AddComponent<Camera>();
            camera.tag = "MainCamera";
            camera.clearFlags = CameraClearFlags.SolidColor;
            camera.backgroundColor = theme.background;
            var light = new GameObject("Main Light").AddComponent<Light>();
            light.type = LightType.Directional;
            new GameObject("EventSystem", typeof(EventSystem), typeof(InputSystemUIInputModule));
            var root = new GameObject("LearningPath");
            root.AddComponent<LearningPathView>();
            root.AddComponent<LearningPathController>();
        }
        var controller = UnityEngine.Object.FindFirstObjectByType<LearningPathController>();
        controller.view = controller.GetComponent<LearningPathView>();
        controller.view.theme = theme;
        controller.view.nodePrefab = nodePrefab;
        controller.view.answerPrefab = answerPrefab;
        EditorSceneManager.SaveScene(EditorSceneManager.GetActiveScene(), Scene);
        AssetDatabase.SaveAssets();
        Debug.Log("LP_SCENE_READY");
    }

    private static Sprite Shape(string name, int kind)
    {
        string path = "Assets/_Game/UI/" + name + ".png";
        if (!File.Exists(path))
        {
            var texture = new Texture2D(128, 128, TextureFormat.RGBA32, false);
            for (int y = 0; y < 128; y++)
                for (int x = 0; x < 128; x++)
                {
                    float dx = x - 63.5f, dy = y - 63.5f;
                    bool inside;
                    if (kind == 1)
                        inside = dx * dx + dy * dy < 62 * 62;
                    else if (kind == 2)
                    {
                        var point = new Vector2(dx, dy);
                        inside = false;
                        var vertices = new Vector2[10];
                        for (int i = 0; i < 10; i++)
                        {
                            float a = (90 + i * 36) * Mathf.Deg2Rad;
                            float r = i % 2 == 0 ? 61 : 28;
                            vertices[i] = new Vector2(Mathf.Cos(a) * r, Mathf.Sin(a) * r);
                        }
                        for (int i = 0, j = 9; i < 10; j = i++)
                            if ((vertices[i].y > point.y) != (vertices[j].y > point.y)
                                && point.x < (vertices[j].x
                                    - vertices[i].x) * (point.y - vertices[i].y) / (vertices[j].y - vertices[i].y)
                                    + vertices[i].x)
                                inside = !inside;
                    }
                    else
                        inside = new Vector2(
                            Mathf.Max(0, Mathf.Abs(dx) - 46),
                            Mathf.Max(0, Mathf.Abs(dy) - 46)).magnitude <= 17;
                    texture.SetPixel(x, y, inside ? Color.white : Color.clear);
                }
            texture.Apply();
            File.WriteAllBytes(path, texture.EncodeToPNG());
            UnityEngine.Object.DestroyImmediate(texture);
            AssetDatabase.ImportAsset(path);
        }
        var importer = (TextureImporter)AssetImporter.GetAtPath(path);
        importer.textureType = TextureImporterType.Sprite;
        importer.spriteImportMode = SpriteImportMode.Single;
        importer.textureCompression = TextureImporterCompression.Uncompressed;
        importer.spriteBorder = kind == 0 ? new Vector4(18, 18, 18, 18) : Vector4.zero;
        importer.SaveAndReimport();
        return AssetDatabase.LoadAssetAtPath<Sprite>(path);
    }

    [MenuItem("GameGiaoDuc/Learning Path/Build Windows")]
    public static void Windows()
    {
        QueueBuild(BuildTarget.StandaloneWindows64, "Builds/LearningPathWindows/GameGiaoDuc.exe");
    }

    [MenuItem("GameGiaoDuc/Learning Path/Build WebGL")]
    public static void WebGL()
    {
        QueueBuild(BuildTarget.WebGL, "Builds/WebGL");
    }

    // Synchronous entry points for Unity's official -batchmode -executeMethod CLI.
    public static void BatchWebGL()
    {
        Build(BuildTarget.WebGL, "Builds/WebGL");
    }

    public static void BatchPracticeEntryWebGL()
    {
        Build(BuildTarget.WebGL, "Builds/PracticeEntryWebGL");
    }

    public static void BatchWindows()
    {
        Build(BuildTarget.StandaloneWindows64, "Builds/LearningPathWindows/GameGiaoDuc.exe");
    }

    private static bool buildQueued;

    private static void QueueBuild(BuildTarget target, string output)
    {
        if (buildQueued || BuildPipeline.isBuildingPlayer)
            return;
        buildQueued = true;
        EditorApplication.delayCall += () =>
        {
            try
            {
                Build(target, output);
            }
            finally
            {
                buildQueued = false;
            }
        };
    }

    [MenuItem("GameGiaoDuc/Learning Path/Quit Editor Safely")]
    public static void QuitSafely()
    {
        for (int i = 0; i < UnityEngine.SceneManagement.SceneManager.sceneCount; i++)
        {
            var scene = UnityEngine.SceneManagement.SceneManager.GetSceneAt(i);
            if (scene.isDirty && scene.path != Scene)
                throw new InvalidOperationException("Other unsaved scene: quit cancelled.");
            if (scene.isDirty)
                EditorSceneManager.SaveScene(scene);
        }
        AssetDatabase.SaveAssets();
        EditorApplication.delayCall += () => EditorApplication.Exit(0);
    }

    private static void Build(BuildTarget target, string output)
    {
        if (!BuildPipeline.IsBuildTargetSupported(BuildPipeline.GetBuildTargetGroup(target), target))
            throw new InvalidOperationException("Missing build module " + target);
        var compression = PlayerSettings.WebGL.compressionFormat;
        var template = PlayerSettings.WebGL.template;
        try
        {
            PlayerSettings.WebGL.compressionFormat = WebGLCompressionFormat.Disabled;
            if (target == BuildTarget.WebGL)
                PlayerSettings.WebGL.template = "PROJECT:LearningPathQA";
            var report = BuildPipeline.BuildPlayer(new BuildPlayerOptions
            {
                scenes = new[] { Scene },
                target = target,
                locationPathName = output,
                options = BuildOptions.Development
            });
            Directory.CreateDirectory("production/qa/evidence/learning-path-v2");
            File.WriteAllText(
                "production/qa/evidence/learning-path-v2/build-" + target + ".txt",
                report.summary.result + " errors=" + report.summary.totalErrors + " size=" + report.summary.totalSize);
            bool outputExists = target == BuildTarget.WebGL
                ? File.Exists(Path.Combine(output, "index.html"))
                : File.Exists(output);
            if (report.summary.totalErrors > 0
                || !outputExists
                || report.summary.result != UnityEditor.Build.Reporting.BuildResult.Succeeded)
                throw new InvalidOperationException(
                    "Build not verified: "
                        + target
                        + " errors="
                        + report.summary.totalErrors
                        + " outputExists="
                        + outputExists);
            Debug.Log("LP_BUILD " + target + " " + report.summary.result);
        }
        finally
        {
            PlayerSettings.WebGL.compressionFormat = compression;
            PlayerSettings.WebGL.template = template;
            AssetDatabase.SaveAssets();
        }
    }
}
