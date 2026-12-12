using System;
using System.IO;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEditor.Build.Reporting;
using UnityEngine;

public static class InteractionHighlightBuild
{
    [MenuItem("GameGiaoDuc/UI/Build Highlight Windows and WebGL")]
    public static void QueueBuild()
    {
        EditorApplication.delayCall += Batch;
    }

    public static void Batch()
    {
        var scene = EditorSceneManager.OpenScene("Assets/_Game/Scenes/LearningPath.unity");
        foreach (var root in scene.GetRootGameObjects())
            InteractionHighlightAuthoring.Check(root);
        foreach (var target in new[] { BuildTarget.StandaloneWindows64, BuildTarget.WebGL })
        {
            var template = PlayerSettings.WebGL.template;
            var compression = PlayerSettings.WebGL.compressionFormat;
            try
            {
                if (target == BuildTarget.WebGL)
                {
                    PlayerSettings.WebGL.template = "PROJECT:LearningPathQA";
                    PlayerSettings.WebGL.compressionFormat = WebGLCompressionFormat.Disabled;
                }
                var suffix = target == BuildTarget.WebGL ? "WebGL" : "Windows/GameGiaoDuc.exe";
                var report = BuildPipeline.BuildPlayer(new BuildPlayerOptions
                {
                    scenes = new[] { scene.path },
                    target = target,
                    options = BuildOptions.None,
                    locationPathName = "Builds/InteractionHighlight20261127/" + suffix
                });
                File.WriteAllText(
                    InteractionHighlightAuthoring.Evidence + target + "-build.txt",
                    report.summary.result
                        + " errors="
                        + report.summary.totalErrors
                        + " bytes="
                        + report.summary.totalSize
                        + "\n"
                        + DateTime.UtcNow.ToString("o"));
                if (report.summary.result != BuildResult.Succeeded || report.summary.totalErrors > 0)
                    throw new Exception("Highlight build failed " + target);
            }
            finally
            {
                PlayerSettings.WebGL.template = template;
                PlayerSettings.WebGL.compressionFormat = compression;
                AssetDatabase.SaveAssets();
            }
        }
    }
}
