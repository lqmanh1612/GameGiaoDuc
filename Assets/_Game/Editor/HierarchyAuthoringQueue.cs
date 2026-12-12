using System;
using System.IO;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;

// Explicit request-file runner for this migration when the MCP transport reloads.
// No request file => no scene edits. State survives Play Mode domain reloads.
[InitializeOnLoad]
public static class HierarchyAuthoringQueue
{
    const string Root = "production/qa/evidence/hierarchy-authoring/";
    const string State = "GameGiaoDuc.HierarchyAuthoring.Stage";
    static double after;

    static HierarchyAuthoringQueue()
    {
        after = EditorApplication.timeSinceStartup + 5;
        EditorApplication.update += Update;
    }

    static void Stage(string value)
    {
        SessionState.SetString(State, value);
        after = EditorApplication.timeSinceStartup + 2;
    }

    [MenuItem("GameGiaoDuc/UI/Hierarchy Authoring/Run Conversion And Smoke Checks")]
    public static void Request()
    {
        Directory.CreateDirectory(Root);
        File.WriteAllText(Root + "convert.request", DateTime.UtcNow.ToString("o"));
        SessionState.SetString(State, "");
        after = EditorApplication.timeSinceStartup + 1;
    }

    static void Update()
    {
        if (EditorApplication.timeSinceStartup < after
            || EditorApplication.isCompiling
            || EditorApplication.isUpdating
            || EditorApplication.isPlayingOrWillChangePlaymode && !EditorApplication.isPlaying)
            return;
        string stage = SessionState.GetString(State, "");
        try
        {
            if (stage == "")
            {
                if (EditorApplication.isPlaying)
                {
                    if (File.Exists(Root + "convert.request"))
                        EditorApplication.isPlaying = false;
                    return;
                }
                if (File.Exists(Root + "convert.running"))
                {
                    Stage("refresh");
                    return;
                }
                if (!File.Exists(Root + "convert.request"))
                    return;
                File.Move(Root + "convert.request", Root + "convert.running");
                Stage("refresh");
                return;
            }
            if (stage == "refresh")
            {
                Stage("compile-wait");
                AssetDatabase.Refresh();
                UnityEditor.Compilation.CompilationPipeline.RequestScriptCompilation();
                after = EditorApplication.timeSinceStartup + 5;
                return;
            }
            if (stage == "compile-wait")
            {
                Stage("convert");
                return;
            }
            if (stage == "convert")
            {
                HierarchyAuthoring.Convert();
                EditorSceneManager.OpenScene("Assets/_Game/Scenes/LearningPath.unity");
                Stage("lp-play");
                EditorApplication.isPlaying = true;
                return;
            }
            if (stage.EndsWith("-play"))
            {
                if (!EditorApplication.isPlaying)
                    return;
                if (stage == "lp-play")
                    HierarchyAuthoring.CheckLearning();
                else
                    HierarchyAuthoring.CheckArcade();
                ScreenCapture.CaptureScreenshot(Root + stage + ".png");
                Stage(stage.Replace("-play", "-capture"));
                return;
            }
            if (stage.EndsWith("-capture"))
            {
                Stage(stage.Replace("-capture", "-exit"));
                EditorApplication.isPlaying = false;
                return;
            }
            if (EditorApplication.isPlaying)
                return;
            if (stage == "lp-exit" || stage == "kd-exit")
            {
                bool defense = stage == "lp-exit";
                EditorSceneManager.OpenScene(
                    "Assets/_Game/Scenes/"
                        + (defense ? "KnowledgeDefensePrototype" : "MonsterBrawlPrototype")
                        + ".unity");
                HierarchyAuthoring.CheckArcade();
                EditorSceneManager.SaveScene(EditorSceneManager.GetActiveScene());
                Stage(defense ? "kd-play" : "mb-play");
                EditorApplication.isPlaying = true;
                return;
            }
            if (stage == "mb-exit")
            {
                EditorSceneManager.OpenScene("Assets/_Game/Scenes/LearningPath.unity");
                File.WriteAllText(
                    Root + "queue-result.txt",
                    "PASS conversion + LearningPath/Defense/Brawl Edit/Play bindings\n"
                        + DateTime.UtcNow.ToString("o"));
                SessionState.SetString(State, "");
                if (File.Exists(Root + "convert.running"))
                    File.Move(Root + "convert.running", Root + "convert.completed-" + DateTime.UtcNow.Ticks);
                Debug.Log("HIERARCHY_QUEUE_PASS");
            }
        }
        catch (Exception error)
        {
            SessionState.SetString(State, "");
            File.WriteAllText(Root + "queue-error.txt", stage + "\n" + error);
            if (File.Exists(Root + "convert.running"))
                File.Move(Root + "convert.running", Root + "convert.failed-" + DateTime.UtcNow.Ticks);
            Debug.LogException(error);
        }
    }
}
