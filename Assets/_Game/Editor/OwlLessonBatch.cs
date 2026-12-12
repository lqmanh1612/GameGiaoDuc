using System;
using System.Diagnostics;
using System.IO;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEditor.Build.Reporting;
using UnityEngine;

// Opt-in handoff to a separate, lower-memory batch Editor. Never closes dirty work.
[InitializeOnLoad]
public static class OwlLessonBatch
{
    static OwlLessonBatch()
    {
        EditorApplication.update += ExitIfRequested;
    }

    static void ExitIfRequested()
    {
        string root = OwlLessonAuthoring.Evidence;
        if (Application.isBatchMode
            || EditorApplication.isCompiling
            || EditorApplication.isUpdating
            || EditorApplication.isPlayingOrWillChangePlaymode
            || !File.Exists(root + "batch-exit.request"))
            return;
        var scene = EditorSceneManager.GetActiveScene();
        if (scene.path != "Assets/_Game/Scenes/LearningPath.unity" || scene.isDirty)
        {
            File.Move(root + "batch-exit.request", root + "batch-exit.blocked-" + DateTime.UtcNow.Ticks);
            File.WriteAllText(
                root + "batch-exit-blocked.txt",
                "Current scene changed or has unsaved edits; Editor kept open.");
            return;
        }
        AssetDatabase.SaveAssets();
        File.Move(root + "batch-exit.request", root + "batch-exit.completed-" + DateTime.UtcNow.Ticks);
        File.WriteAllText(
            root + "batch-exit.txt",
            "Clean LearningPath scene; closing Editor for scoped batch build. PID=" + Process.GetCurrentProcess().Id);
        EditorApplication.Exit(0);
    }

    public static void WebGL()
    {
        string root = OwlLessonAuthoring.Evidence;
        if (!Application.isBatchMode)
            throw new InvalidOperationException("Use a dedicated batch Editor.");
        if (!File.Exists(root + "checks.txt"))
            throw new InvalidOperationException("UI checks required.");
        var template = PlayerSettings.WebGL.template;
        var compression = PlayerSettings.WebGL.compressionFormat;
        try
        {
            PlayerSettings.WebGL.template = "PROJECT:LearningPathQA";
            PlayerSettings.WebGL.compressionFormat = WebGLCompressionFormat.Disabled;
            File.AppendAllText(
                root + "build-progress.txt",
                "START WebGL batch retry " + DateTime.UtcNow.ToString("o") + "\n");
            var report = BuildPipeline.BuildPlayer(new BuildPlayerOptions
            {
                scenes = new[] { "Assets/_Game/Scenes/LearningPath.unity" },
                target = BuildTarget.WebGL,
                locationPathName = OwlLessonAuthoring.BuildRoot + "WebGL",
                options = BuildOptions.None
            });
            File.AppendAllText(
                root + "build-progress.txt",
                "WebGL batch "
                    + report.summary.result
                    + " errors="
                    + report.summary.totalErrors
                    + " bytes="
                    + report.summary.totalSize
                    + "\n");
            if (report.summary.result != BuildResult.Succeeded || report.summary.totalErrors != 0)
                throw new Exception("WebGL batch failed.");
            File.WriteAllText(
                root + "webgl-batch-result.txt",
                "PASS production WebGL build, zero errors\n" + DateTime.UtcNow.ToString("o"));
        }
        finally
        {
            PlayerSettings.WebGL.template = template;
            PlayerSettings.WebGL.compressionFormat = compression;
            AssetDatabase.SaveAssets();
        }
    }
}
