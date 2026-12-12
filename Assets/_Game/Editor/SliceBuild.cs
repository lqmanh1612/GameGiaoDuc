using System.IO;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEditor.Build.Reporting;
using UnityEngine;
using GameGiaoDuc.Slice;

public static class SliceBuild
{
    private const string ScenePath = "Assets/_Game/Scenes/VerticalSlice.unity";

    [MenuItem("GameGiaoDuc/Slice/Create Scene")]
    public static void CreateScene()
    {
        Directory.CreateDirectory("Assets/_Game/Scenes");
        if (File.Exists(ScenePath))
        {
            EditorSceneManager.OpenScene(ScenePath);
            return;
        }
        var scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
        var camera = new GameObject("Main Camera").AddComponent<Camera>();
        camera.clearFlags = CameraClearFlags.SolidColor;
        camera.backgroundColor = new Color(0.055f, 0.10f, 0.18f);
        camera.tag = "MainCamera";
        new GameObject("VerticalSlice").AddComponent<VerticalSliceClient>();
        EditorSceneManager.SaveScene(scene, ScenePath);
        Debug.Log("SLICE_SCENE_READY");
    }

    [MenuItem("GameGiaoDuc/Slice/Check Build Support")]
    public static void CheckSupport()
    {
        Debug.Log("SLICE_BUILD_SUPPORT Windows=" + BuildPipeline.IsBuildTargetSupported(
            BuildTargetGroup.Standalone,
            BuildTarget.StandaloneWindows64)
            + " WebGL=" + BuildPipeline.IsBuildTargetSupported(BuildTargetGroup.WebGL, BuildTarget.WebGL)
            + " Editor=" + EditorApplication.applicationPath);
    }

    [MenuItem("GameGiaoDuc/Slice/Build Windows")]
    public static void Windows()
    {
        Build(BuildTarget.StandaloneWindows64, "Builds/Desktop/GameGiaoDuc.exe");
    }

    [MenuItem("GameGiaoDuc/Slice/Build WebGL")]
    public static void WebGL()
    {
        Build(BuildTarget.WebGL, "Builds/WebGL");
    }

    private static void Build(BuildTarget target, string path)
    {
        if (!BuildPipeline.IsBuildTargetSupported(BuildPipeline.GetBuildTargetGroup(target), target))
            throw new System.InvalidOperationException("Build module missing: " + target);
        var oldCompression = PlayerSettings.WebGL.compressionFormat;
        try
        {
            PlayerSettings.WebGL.compressionFormat = WebGLCompressionFormat.Disabled;
            var report = BuildPipeline.BuildPlayer(new BuildPlayerOptions
            {
                scenes = new[] { ScenePath },
                locationPathName = path,
                target = target,
                options = BuildOptions.Development
            });
            Directory.CreateDirectory("production/qa/evidence/vertical-slice");
            File.WriteAllText(
                "production/qa/evidence/vertical-slice/build-" + target + ".txt",
                report.summary.result + " errors=" + report.summary.totalErrors + " size=" + report.summary.totalSize);
            Debug.Log("SLICE_BUILD " + target + " " + report.summary.result);
        }
        finally
        {
            PlayerSettings.WebGL.compressionFormat = oldCompression;
        }
    }
}
