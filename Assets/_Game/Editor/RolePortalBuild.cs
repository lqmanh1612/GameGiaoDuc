using System;
using System.IO;
using GameGiaoDuc.Learning;
using GameGiaoDuc.Slice;
using UnityEditor;
using UnityEditor.Build.Reporting;
using UnityEngine;

public static class RolePortalBuild
{
    public const string Evidence = "production/qa/evidence/login-portals/", Root = "Builds/RolePortals20261125/";

    public static void Windows() => Build(BuildTarget.StandaloneWindows64, "Windows/GameGiaoDuc.exe");

    public static void WebGL() => Build(BuildTarget.WebGL, "WebGL");

    static void Build(BuildTarget target, string suffix)
    {
        if (!Application.isBatchMode)
            throw new InvalidOperationException("Use a dedicated batch Editor.");
        Directory.CreateDirectory(Evidence);
        var json = JsonUtility.ToJson(new PortalLoginBody { username = "fixture", password = "not-a-credential" });
        if (!json.Contains("\"portal\":\"STUDENT\"") || !json.Contains("\"username\":\"fixture\""))
            throw new Exception("Student portal login serialization failed");
        var ui = AssetDatabase.LoadAssetAtPath<LearningUiCatalog>(
            "Assets/_Game/Prefabs/UI/Screens/LearningUiCatalog.asset");
        if (!ui.milestone || !ui.error || ui.error.texts.Length < 2)
            throw new Exception("Auth UI or milestone binding lost");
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
                    + "\nStudent portal JSON/bindings verified\n"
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
