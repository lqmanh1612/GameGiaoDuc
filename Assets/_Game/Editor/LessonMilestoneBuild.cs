using System;
using System.IO;
using UnityEditor;
using UnityEditor.Build.Reporting;
using UnityEngine;

public static class LessonMilestoneBuild
{
    public static void Windows() => Build(BuildTarget.StandaloneWindows64, "Windows/GameGiaoDuc.exe");

    public static void WebGL() => Build(BuildTarget.WebGL, "WebGL");

    static void Build(BuildTarget target, string suffix)
    {
        if (!Application.isBatchMode || !File.Exists(LessonMilestoneAuthoring.Evidence + "checks.txt"))
            throw new InvalidOperationException("Run milestone checks in a dedicated Editor first.");
        var template = PlayerSettings.WebGL.template;
        var compression = PlayerSettings.WebGL.compressionFormat;
        try
        {
            if (target == BuildTarget.WebGL)
            {
                PlayerSettings.WebGL.template = "PROJECT:LearningPathQA";
                PlayerSettings.WebGL.compressionFormat = WebGLCompressionFormat.Disabled;
            }
            var report = BuildPipeline.BuildPlayer(new BuildPlayerOptions
            {
                scenes = new[] { "Assets/_Game/Scenes/LearningPath.unity" },
                target = target,
                locationPathName = LessonMilestoneAuthoring.BuildRoot + suffix,
                options = BuildOptions.None
            });
            File.WriteAllText(
                LessonMilestoneAuthoring.Evidence + target + "-build.txt",
                report.summary.result
                    + " errors="
                    + report.summary.totalErrors
                    + " bytes="
                    + report.summary.totalSize
                    + "\n"
                    + DateTime.UtcNow.ToString("o"));
            if (report.summary.result != BuildResult.Succeeded || report.summary.totalErrors != 0)
                throw new Exception("Build failed: " + target);
        }
        finally
        {
            PlayerSettings.WebGL.template = template;
            PlayerSettings.WebGL.compressionFormat = compression;
            AssetDatabase.SaveAssets();
        }
    }
}
