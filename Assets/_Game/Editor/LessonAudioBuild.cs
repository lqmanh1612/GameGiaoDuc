using System;
using System.IO;
using UnityEditor;
using UnityEditor.Build.Reporting;
using UnityEditor.SceneManagement;
using UnityEngine;

public static class LessonAudioBuild
{
    public static void Batch()
    {
        EditorSceneManager.OpenScene("Assets/_Game/Scenes/LearningPath.unity");
        LessonAudioAuthoring.Check();
        if (Array.IndexOf(Environment.GetCommandLineArgs(), "-lessonWebOnly") < 0)
            Build(BuildTarget.StandaloneWindows64, "Windows/GameGiaoDuc.exe");
        Build(BuildTarget.WebGL, "WebGL");
    }

    static void Build(BuildTarget target, string suffix)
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
            var report = BuildPipeline.BuildPlayer(new BuildPlayerOptions
            {
                scenes = new[] { "Assets/_Game/Scenes/LearningPath.unity" },
                target = target,
                options = BuildOptions.None,
                locationPathName = "Builds/LessonAudio20261126/" + suffix
            });
            File.WriteAllText(
                "production/qa/evidence/lesson-audio/" + target + "-build.txt",
                report.summary.result
                    + " errors="
                    + report.summary.totalErrors
                    + " bytes="
                    + report.summary.totalSize
                    + "\n"
                    + DateTime.UtcNow.ToString("o"));
            if (report.summary.result != BuildResult.Succeeded || report.summary.totalErrors > 0)
                throw new InvalidOperationException("Audio player build failed: " + target);
        }
        finally
        {
            PlayerSettings.WebGL.template = template;
            PlayerSettings.WebGL.compressionFormat = compression;
            AssetDatabase.SaveAssets();
        }
    }
}
