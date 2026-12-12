using System;
using System.IO;
using GameGiaoDuc.Learning;
using UnityEditor;
using UnityEngine;

[InitializeOnLoad]
public static class LessonAudioQa
{
    const string Key = "GameGiaoDuc.LessonAudioQA", Folder = "production/qa/evidence/lesson-audio/";

    static LessonAudioQa()
    {
        EditorApplication.update += Tick;
    }

    public static void Batch()
    {
        LessonAudioAuthoring.Install();
        SessionState.SetInt(Key, 1);
        EditorApplication.isPlaying = true;
    }

    static void Need(bool condition, string name)
    {
        if (!condition)
            throw new Exception(name);
    }

    static void Tick()
    {
        if (EditorApplication.isCompiling || EditorApplication.isUpdating)
            return;
        int phase = SessionState.GetInt(Key, 0);
        try
        {
            if (phase == 1 && EditorApplication.isPlaying)
            {
                var audio = UnityEngine.Object.FindFirstObjectByType<LessonAudio>();
                if (!audio)
                    return;
                bool had = PlayerPrefs.HasKey("reducedMotion"),
                    hadMaster = PlayerPrefs.HasKey(GameAudioPreferences.MasterKey),
                    hadSfx = PlayerPrefs.HasKey(GameAudioPreferences.SfxKey);
                int saved = PlayerPrefs.GetInt("reducedMotion", 0);
                float master = GameAudioPreferences.Master, sfx = GameAudioPreferences.Sfx;
                try
                {
                    PlayerPrefs.SetInt("reducedMotion", 0);
                    PlayerPrefs.SetFloat(GameAudioPreferences.MasterKey, 1);
                    PlayerPrefs.SetFloat(GameAudioPreferences.SfxKey, 1);
                    GameAudioPreferences.Apply();
                    audio.Begin("audio-qa-one");
                    Need(audio.Feedback("a", true), "correct cue");
                    Need(!audio.Feedback("a", true), "duplicate reconciliation silent");
                    Need(audio.Feedback("b", false), "incorrect cue");
                    Need(audio.Milestone(LessonMilestone.ThreeCorrect), "streak cue");
                    Need(!audio.Milestone(LessonMilestone.ThreeCorrect), "milestone once");
                    Need(audio.Milestone(LessonMilestone.Halfway), "halfway cue");
                    Need(audio.Completed("one"), "completion cue");
                    Need(!audio.Completed("one"), "finish retry silent");
                    PlayerPrefs.SetFloat(GameAudioPreferences.MasterKey, 0);
                    audio.Silence();
                    Need(!audio.Feedback("muted", true), "master mute silent");
                    PlayerPrefs.SetFloat(GameAudioPreferences.MasterKey, 1);
                    audio.Begin("audio-qa-two");
                    Need(audio.Feedback("a", true), "new session replays cue");
                    Need(
                        audio.Milestone(LessonMilestone.ThreeCorrect | LessonMilestone.Halfway),
                        "combined milestone one cue");
                    File.WriteAllText(
                        Folder + "runtime-qa.txt",
                        "PASS11: five cues, duplicate/finish/milestone suppression, mute, session reset, combined milestone\n"
                            + DateTime.UtcNow.ToString("o"));
                }
                finally
                {
                    audio.Silence();
                    if (had)
                        PlayerPrefs.SetInt("reducedMotion", saved);
                    else
                        PlayerPrefs.DeleteKey("reducedMotion");
                    if (hadMaster)
                        PlayerPrefs.SetFloat(GameAudioPreferences.MasterKey, master);
                    else
                        PlayerPrefs.DeleteKey(GameAudioPreferences.MasterKey);
                    if (hadSfx)
                        PlayerPrefs.SetFloat(GameAudioPreferences.SfxKey, sfx);
                    else
                        PlayerPrefs.DeleteKey(GameAudioPreferences.SfxKey);
                    GameAudioPreferences.Apply();
                    PlayerPrefs.Save();
                }
                SessionState.SetInt(Key, 2);
                EditorApplication.isPlaying = false;
            }
            else if (phase == 2 && !EditorApplication.isPlayingOrWillChangePlaymode)
            {
                SessionState.SetInt(Key, 0);
                EditorApplication.Exit(0);
            }
        }
        catch (Exception e)
        {
            SessionState.SetInt(Key, 0);
            File.WriteAllText(Folder + "qa-error.txt", e.ToString());
            EditorApplication.Exit(1);
        }
    }
}
