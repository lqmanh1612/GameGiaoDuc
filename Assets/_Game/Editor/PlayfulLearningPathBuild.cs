using System;
using System.IO;
using UnityEditor;
using UnityEditor.Build.Reporting;
using UnityEngine;

[InitializeOnLoad]
public static class PlayfulLearningPathBuild
{
    const string Root = PlayfulLearningPathAuthoring.Evidence;
    static bool running;

    static PlayfulLearningPathBuild()
    {
        EditorApplication.update += Tick;
    }

    static void Tick()
    {
        if (running
            || EditorApplication.isCompiling
            || EditorApplication.isUpdating
            || Application.isPlaying
            || !File.Exists(Root + "build.request")
            || File.Exists(Root + "qa.request")
            || File.Exists(Root + "qa.running"))
            return;
        // A request writer or antivirus may briefly hold the file. Retry on the
        // next Editor tick rather than leaving the runner permanently busy.
        try
        {
            File.Move(Root + "build.request", Root + "build.running");
        }
        catch (IOException)
        {
            return;
        }
        running = true;
        try
        {
            if (!File.Exists(Root + "checks.txt"))
                throw new Exception("Playful path UI checks must complete before building.");
            Build(BuildTarget.StandaloneWindows64, "Windows/GameGiaoDuc.exe");
            Build(BuildTarget.WebGL, "WebGL");
            File.WriteAllText(
                Root + "build-result.txt",
                "PASS Windows and WebGL production builds, zero errors\n" + DateTime.UtcNow.ToString("o"));
            File.Move(Root + "build.running", Root + "build.completed-" + DateTime.UtcNow.Ticks);
        }
        catch (Exception e)
        {
            File.WriteAllText(Root + "build-error.txt", e.ToString());
            File.Move(Root + "build.running", Root + "build.failed-" + DateTime.UtcNow.Ticks);
            Debug.LogException(e);
        }
        finally
        {
            running = false;
        }
    }

    static void Build(BuildTarget target, string relative)
    {
        if (!BuildPipeline.IsBuildTargetSupported(BuildPipeline.GetBuildTargetGroup(target), target))
            throw new Exception("Missing build support: " + target);
        var template = PlayerSettings.WebGL.template;
        var compression = PlayerSettings.WebGL.compressionFormat;
        try
        {
            if (target == BuildTarget.WebGL)
            {
                PlayerSettings.WebGL.template = "PROJECT:LearningPathQA";
                PlayerSettings.WebGL.compressionFormat = WebGLCompressionFormat.Disabled;
            }
            var output = PlayfulLearningPathAuthoring.BuildRoot + relative;
            Directory.CreateDirectory(Path.GetDirectoryName(output));
            File.AppendAllText(
                Root + "build-progress.txt",
                "START " + target + " " + DateTime.UtcNow.ToString("o") + "\n");
            var report = BuildPipeline.BuildPlayer(new BuildPlayerOptions
            {
                scenes = new[] { "Assets/_Game/Scenes/LearningPath.unity" },
                target = target,
                locationPathName = output,
                options = BuildOptions.None
            });
            File.AppendAllText(
                Root + "build-progress.txt",
                target
                    + " "
                    + report.summary.result
                    + " errors="
                    + report.summary.totalErrors
                    + " bytes="
                    + report.summary.totalSize
                    + "\n");
            if (report.summary.result != BuildResult.Succeeded || report.summary.totalErrors != 0)
                throw new Exception("Failed " + target + " build.");
        }
        finally
        {
            PlayerSettings.WebGL.template = template;
            PlayerSettings.WebGL.compressionFormat = compression;
            AssetDatabase.SaveAssets();
        }
    }
}
