using System;
using System.IO;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;

// Explicit file requests make scoped QA/builds independent of MCP reloads.
[InitializeOnLoad]
public static class UnifiedStudentWorkQueue
{
    const string Root = UnifiedStudentBuild.Evidence, Key = "GameGiaoDuc.UnifiedStudent.QaPending";

    static UnifiedStudentWorkQueue()
    {
        EditorApplication.update += Tick;
    }

    public static void StartQa()
    {
        Directory.CreateDirectory(Root);
        File.WriteAllText(Root + "qa.request", DateTime.UtcNow.ToString("o"));
    }

    public static void StartExpiredQa()
    {
        Directory.CreateDirectory(Root);
        File.WriteAllText(Root + "expired.request", DateTime.UtcNow.ToString("o"));
    }

    static void Tick()
    {
        if (EditorApplication.isCompiling
            || EditorApplication.isUpdating
            || EditorApplication.isPlayingOrWillChangePlaymode && !EditorApplication.isPlaying)
            return;
        try
        {
            if (SessionState.GetBool(Key, false) && Application.isPlaying)
            {
                SessionState.SetBool(Key, false);
                if (SessionState.GetBool(Key + ".Expired", false))
                    UnifiedStudentQa.RunExpired();
                else
                    UnifiedStudentQa.Run();
                return;
            }
            if (File.Exists(Root + "expired.request"))
            {
                if (Application.isPlaying)
                    throw new InvalidOperationException("Stop existing Play first.");
                File.Move(Root + "expired.request", Root + "expired.started-" + DateTime.UtcNow.Ticks);
                SessionState.SetBool(Key + ".Expired", true);
                SessionState.SetBool(Key, true);
                EditorApplication.isPlaying = true;
                return;
            }
            if (!File.Exists(Root + "qa.request"))
                return;
            if (Application.isPlaying)
                throw new InvalidOperationException("Stop existing Play first.");
            var scene = EditorSceneManager.GetActiveScene();
            if (scene.path != "Assets/_Game/Scenes/LearningPath.unity" || scene.isDirty)
                throw new InvalidOperationException("A clean LearningPath scene is required.");
            File.Move(Root + "qa.request", Root + "qa.started-" + DateTime.UtcNow.Ticks);
            SessionState.SetBool(Key + ".Expired", false);
            SessionState.SetBool(Key, true);
            EditorApplication.isPlaying = true;
        }
        catch (Exception e)
        {
            SessionState.SetBool(Key, false);
            if (File.Exists(Root + "qa.request"))
                File.Move(Root + "qa.request", Root + "qa.failed-" + DateTime.UtcNow.Ticks);
            File.WriteAllText(Root + "queue-error.txt", e.Message);
        }
    }
}
