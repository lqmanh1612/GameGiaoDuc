using System;
using System.IO;
using GameGiaoDuc.KnowledgeDefense;
using GameGiaoDuc.Learning;
using UnityEditor;
using UnityEditor.Build.Reporting;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.InputSystem.UI;

public static class KnowledgeDefenseBuild
{
    private const string ScenePath = "Assets/_Game/Scenes/KnowledgeDefensePrototype.unity";
    private const string OutputPath = "Builds/KnowledgeDefenseWebGL";

    private static void PrepareScene()
    {
        if (File.Exists(ScenePath))
            return;
        var theme = AssetDatabase.LoadAssetAtPath<LearningTheme>("Assets/_Game/UI/LearningTheme.asset");
        var sample = AssetDatabase.LoadAssetAtPath<TextAsset>("Assets/_Game/Resources/KnowledgeDefenseV1.json");
        if (!theme || !sample)
            throw new InvalidOperationException("Knowledge Defense assets are missing.");
        var scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
        var camera = new GameObject("Camera").AddComponent<Camera>();
        camera.clearFlags = CameraClearFlags.SolidColor;
        camera.backgroundColor = new Color32(246, 246, 253, 255);
        new GameObject("EventSystem", typeof(EventSystem), typeof(InputSystemUIInputModule));
        var screen = new GameObject("Knowledge Defense").AddComponent<KnowledgeDefenseScreen>();
        screen.theme = theme;
        screen.sample = sample;
        if (!EditorSceneManager.SaveScene(scene, ScenePath))
            throw new InvalidOperationException("Knowledge Defense scene could not be saved.");
    }

    public static void BatchWebGL()
    {
        PrepareScene();
        var template = PlayerSettings.WebGL.template;
        var compression = PlayerSettings.WebGL.compressionFormat;
        try
        {
            PlayerSettings.WebGL.template = "PROJECT:KnowledgeDefense";
            PlayerSettings.WebGL.compressionFormat = WebGLCompressionFormat.Disabled;
            var report = BuildPipeline.BuildPlayer(new BuildPlayerOptions
            {
                scenes = new[] { ScenePath },
                target = BuildTarget.WebGL,
                locationPathName = OutputPath,
                options = BuildOptions.None
            });
            var summary = report.summary;
            Debug.Log(
                $"KD_BUILD {summary.result} errors={summary.totalErrors} warnings={summary.totalWarnings} bytes={summary.totalSize}");
            if (summary.result != BuildResult.Succeeded || summary.totalErrors != 0 ||
                !File.Exists(Path.Combine(OutputPath, "index.html")))
                throw new InvalidOperationException("Knowledge Defense WebGL build failed.");
        }
        finally
        {
            PlayerSettings.WebGL.template = template;
            PlayerSettings.WebGL.compressionFormat = compression;
            AssetDatabase.SaveAssets();
        }
    }
}
