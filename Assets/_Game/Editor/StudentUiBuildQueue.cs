using System;
using System.IO;
using UnityEditor;
using UnityEditor.Build.Reporting;
using UnityEngine;

[InitializeOnLoad]
public static class StudentUiBuildQueue
{
    const string Evidence = StudentWebFidelity.Evidence;
    static bool running;

    static StudentUiBuildQueue()
    {
        EditorApplication.update += Tick;
    }

    static void Tick()
    {
        if (running
            || Application.isPlaying
            || EditorApplication.isCompiling
            || EditorApplication.isUpdating
            || !File.Exists(Evidence + "build.request")
            || File.Exists(Evidence + "style.running")
            || File.Exists(Evidence + "style.request"))
            return;
        running = true;
        File.Move(Evidence + "build.request", Evidence + "build.running");
        try
        {
            if (!File.Exists(Evidence + "result.txt"))
                throw new Exception("UI checks not complete.");
            Build(BuildTarget.StandaloneWindows64, "LearningPath", "Windows/GameGiaoDuc.exe", null);
            Build(BuildTarget.WebGL, "LearningPath", "WebGL", "PROJECT:LearningPathQA");
            File.WriteAllText(
                Evidence + "build-result.txt",
                "PASS Windows + LearningPath WebGL; unchanged arcade builds retained\n"
                    + DateTime.UtcNow.ToString("o"));
            File.Move(Evidence + "build.running", Evidence + "build.completed-" + DateTime.UtcNow.Ticks);
        }
        catch (Exception error)
        {
            File.WriteAllText(Evidence + "build-error.txt", error.ToString());
            File.Move(Evidence + "build.running", Evidence + "build.failed-" + DateTime.UtcNow.Ticks);
            Debug.LogException(error);
        }
        finally
        {
            running = false;
        }
    }

    static void Build(BuildTarget target, string scene, string folder, string template)
    {
        if (!BuildPipeline.IsBuildTargetSupported(BuildPipeline.GetBuildTargetGroup(target), target))
            throw new Exception("Build support unavailable: " + target);
        string oldTemplate = PlayerSettings.WebGL.template;
        var oldCompression = PlayerSettings.WebGL.compressionFormat;
        try
        {
            if (template != null)
                PlayerSettings.WebGL.template = template;
            PlayerSettings.WebGL.compressionFormat = WebGLCompressionFormat.Disabled;
            string output = StudentWebFidelity.BuildRoot + folder;
            Directory.CreateDirectory(Path.GetDirectoryName(output));
            File.AppendAllText(
                Evidence + "build-progress.txt",
                "START " + folder + " " + DateTime.UtcNow.ToString("o") + "\n");
            var report = BuildPipeline.BuildPlayer(new BuildPlayerOptions
            {
                scenes = new[] { "Assets/_Game/Scenes/" + scene + ".unity" },
                target = target,
                locationPathName = output,
                options = BuildOptions.None
            });
            File.AppendAllText(
                Evidence + "build-progress.txt",
                report.summary.result
                    + " "
                    + folder
                    + " errors="
                    + report.summary.totalErrors
                    + " bytes="
                    + report.summary.totalSize
                    + "\n");
            if (report.summary.result != BuildResult.Succeeded || report.summary.totalErrors != 0)
                throw new Exception("Build failed: " + folder);
        }
        finally
        {
            PlayerSettings.WebGL.template = oldTemplate;
            PlayerSettings.WebGL.compressionFormat = oldCompression;
            AssetDatabase.SaveAssets();
        }
    }
}
