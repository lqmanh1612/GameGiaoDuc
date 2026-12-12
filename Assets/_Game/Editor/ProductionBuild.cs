using System;
using System.IO;
using UnityEditor;
using UnityEditor.Build.Reporting;
using UnityEngine;

// Public delivery players omit Development/QA hooks. Runtime gameplay is unchanged.
public static class ProductionBuild
{
    public static void Batch()
    {
        Build(BuildTarget.WebGL, "Builds/ReleaseWebGL");
        Build(BuildTarget.StandaloneWindows64, "Builds/ReleaseWindows/GameGiaoDuc.exe");
    }

    private static void Build(BuildTarget target, string output)
    {
        if (!BuildPipeline.IsBuildTargetSupported(BuildPipeline.GetBuildTargetGroup(target), target))
            throw new InvalidOperationException("Missing build support: " + target);
        var template = PlayerSettings.WebGL.template;
        var compression = PlayerSettings.WebGL.compressionFormat;
        try
        {
            if (target == BuildTarget.WebGL)
                PlayerSettings.WebGL.template = "PROJECT:LearningPathQA";
            PlayerSettings.WebGL.compressionFormat = WebGLCompressionFormat.Disabled;
            var report = BuildPipeline.BuildPlayer(new BuildPlayerOptions
            {
                scenes = new[] { "Assets/_Game/Scenes/LearningPath.unity" },
                target = target,
                locationPathName = output,
                options = BuildOptions.None
            });
            Debug.Log(
                $"PRODUCTION_BUILD {target} {report.summary.result} errors={report.summary.totalErrors} warnings={report.summary.totalWarnings}");
            if (report.summary.result != BuildResult.Succeeded || report.summary.totalErrors != 0 ||
                !File.Exists(target == BuildTarget.WebGL ? Path.Combine(output, "index.html") : output))
                throw new InvalidOperationException("Production build failed: " + target);
        }
        finally
        {
            PlayerSettings.WebGL.template = template;
            PlayerSettings.WebGL.compressionFormat = compression;
            AssetDatabase.SaveAssets();
        }
    }
}
