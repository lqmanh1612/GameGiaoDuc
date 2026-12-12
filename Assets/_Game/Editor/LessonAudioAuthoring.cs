using System;
using System.IO;
using GameGiaoDuc.Learning;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;

public static class LessonAudioAuthoring
{
    const string Scene = "Assets/_Game/Scenes/LearningPath.unity",
        Folder = "Assets/_Game/Audio/Lessons/",
        Prefab = "Assets/_Game/Prefabs/UI/LessonAudio.prefab";

    [MenuItem("GameGiaoDuc/Audio/Install Lesson Sounds")]
    public static void Install()
    {
        if (Application.isPlaying)
            throw new InvalidOperationException("Stop Play first.");
        var scene = EditorSceneManager.GetActiveScene();
        if (scene.path != Scene)
        {
            if (scene.isDirty)
                throw new InvalidOperationException("Save your current scene first.");
            scene = EditorSceneManager.OpenScene(Scene);
        }
        if (scene.isDirty)
            throw new InvalidOperationException("Save LearningPath before authoring audio.");
        AssetDatabase.Refresh();
        var view = UnityEngine.Object.FindFirstObjectByType<LearningPathView>();
        var audio = view.GetComponentInChildren<LessonAudio>(true);
        if (!audio)
        {
            var go = new GameObject("Lesson Audio", typeof(AudioSource), typeof(LessonAudio));
            go.transform.SetParent(view.transform, false);
            audio = go.GetComponent<LessonAudio>();
        }
        audio.source = audio.GetComponent<AudioSource>();
        audio.source.playOnAwake = false;
        audio.source.loop = false;
        audio.source.spatialBlend = 0;
        audio.source.volume = 1;
        audio.correct = Clip("correct");
        audio.incorrect = Clip("incorrect");
        audio.streak = Clip("streak");
        audio.halfway = Clip("halfway");
        audio.complete = Clip("complete");
        view.lessonAudio = audio;
        if (UnityEngine.Object.FindObjectsByType<AudioListener>(FindObjectsSortMode.None).Length == 0)
            audio.gameObject.AddComponent<AudioListener>();
        PrefabUtility.SaveAsPrefabAssetAndConnect(audio.gameObject, Prefab, InteractionMode.AutomatedAction);
        EditorSceneManager.MarkSceneDirty(scene);
        EditorSceneManager.SaveScene(scene);
        AssetDatabase.SaveAssets();
        Check();
    }

    static AudioClip Clip(string name)
    {
        var clip = AssetDatabase.LoadAssetAtPath<AudioClip>(Folder + name + ".wav");
        if (!clip)
            throw new InvalidOperationException("Missing sound " + name);
        return clip;
    }

    [MenuItem("GameGiaoDuc/Audio/Check Lesson Sounds")]
    public static void Check()
    {
        var view = UnityEngine.Object.FindFirstObjectByType<LearningPathView>();
        var audio = view.lessonAudio;
        if (UnityEngine.Object.FindObjectsByType<AudioListener>(FindObjectsSortMode.None).Length != 1)
            throw new InvalidOperationException("Exactly one active AudioListener required");
        if (!audio || !audio.source || audio.source.playOnAwake || audio.source.loop || audio.source.spatialBlend != 0)
            throw new InvalidOperationException("Invalid authored audio source");
        foreach (var clip in new[] { audio.correct, audio.incorrect, audio.streak, audio.halfway, audio.complete })
        {
            if (!clip || clip.length <= 0 || clip.length > 1 || clip.channels != 1)
                throw new InvalidOperationException("Invalid cue");
            clip.LoadAudioData();
            var samples = new float[clip.samples];
            if (!clip.GetData(samples, 0)
                || !Array.Exists(samples, s => Mathf.Abs(s) > .01f)
                || Array.Exists(samples, s => Mathf.Abs(s) > .95f))
                throw new InvalidOperationException("Silent/clipped cue");
        }
        Directory.CreateDirectory("production/qa/evidence/lesson-audio");
        File.WriteAllText(
            "production/qa/evidence/lesson-audio/authoring.txt",
            "PASS: five non-silent unclipped mono clips; authored source and prefab; 2D, no autoplay/loop\n"
                + DateTime.UtcNow.ToString("o"));
    }

    public static void Batch()
    {
        Install();
    }
}
