using System;
using System.IO;
using UnityEditor;
using UnityEditor.Build.Reporting;
using UnityEngine;

// Staged players: do not replace the last verified delivery while tests run.
public static class UnifiedStudentBuild
{
    public const string Root = "Builds/UnifiedStudent20261126/";
    public const string Evidence = "production/qa/evidence/unified-student-unity/";

    [MenuItem("GameGiaoDuc/Student/Build Unified Windows")]
    public static void Windows() => Build(BuildTarget.StandaloneWindows64, "Windows/GameGiaoDuc.exe");

    [MenuItem("GameGiaoDuc/Student/Build Unified WebGL")]
    public static void WebGL() => Build(BuildTarget.WebGL, "WebGL");

    public static void Batch()
    {
        Windows();
        WebGL();
    }

    static void Build(BuildTarget target, string suffix)
    {
        if (Application.isPlaying || EditorApplication.isCompiling)
            throw new InvalidOperationException("Stop Play and finish compilation before building.");
        if (!BuildPipeline.IsBuildTargetSupported(BuildPipeline.GetBuildTargetGroup(target), target))
            throw new InvalidOperationException("Build support missing: " + target);
        Directory.CreateDirectory(Evidence);
        string template = PlayerSettings.WebGL.template;
        var compression = PlayerSettings.WebGL.compressionFormat;
        File.WriteAllText(Evidence + target + "-build.txt", "RUNNING " + DateTime.UtcNow.ToString("o"));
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
                locationPathName = Root + suffix,
                options = BuildOptions.None
            });
            File.WriteAllText(
                Evidence + target + "-build.txt",
                report.summary.result
                    + " errors="
                    + report.summary.totalErrors
                    + " bytes="
                    + report.summary.totalSize
                    + "\n"
                    + DateTime.UtcNow.ToString("o"));
            if (report.summary.result != BuildResult.Succeeded || report.summary.totalErrors > 0)
                throw new InvalidOperationException("Unified build failed: " + target);
        }
        catch (Exception error)
        {
            File.AppendAllText(Evidence + target + "-build.txt", "\nFAILED " + error.Message);
            throw;
        }
        finally
        {
            PlayerSettings.WebGL.template = template;
            PlayerSettings.WebGL.compressionFormat = compression;
            AssetDatabase.SaveAssets();
        }
    }
}
