using System;
using System.IO;
using UnityEditor;
using UnityEditor.Build.Reporting;
using UnityEditor.SceneManagement;
using UnityEngine;
using GameGiaoDuc.KnowledgeDefense;

public static class DefenseFeedbackBuild
{
    public static void RepairAndBuild()
    {
        DefenseFeedbackAuthoring.Install();
        Batch();
    }

    public static void Batch()
    {
        EditorSceneManager.OpenScene("Assets/_Game/Scenes/LearningPath.unity");
        DefenseFeedbackAuthoring.Check(
            UnityEngine.Object.FindFirstObjectByType<KnowledgeDefenseScreen>(FindObjectsInactive.Include));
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
                var r = BuildPipeline.BuildPlayer(new BuildPlayerOptions
                {
                    scenes = new[] { "Assets/_Game/Scenes/LearningPath.unity" },
                    target = target,
                    options = BuildOptions.None,
                    locationPathName = "Builds/DefenseAudio20261126/" + suffix
                });
                File.WriteAllText(
                    DefenseFeedbackAuthoring.Evidence + target + "-build.txt",
                    r.summary.result
                        + " errors="
                        + r.summary.totalErrors
                        + " bytes="
                        + r.summary.totalSize
                        + "\n"
                        + DateTime.UtcNow.ToString("o"));
                if (r.summary.result != BuildResult.Succeeded || r.summary.totalErrors > 0)
                    throw new Exception("Defense audio build failed " + target);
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
