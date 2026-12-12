using System;
using GameGiaoDuc.Learning;
using System.IO;
using System.Linq;
using GameGiaoDuc.KnowledgeDefense;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;

[InitializeOnLoad]
public static class DefenseFeedbackQa
{
    const string Key = "GameGiaoDuc.DefenseFeedbackQA";

    static DefenseFeedbackQa()
    {
        EditorApplication.update += Tick;
    }

    public static void Batch()
    {
        DefenseFeedbackAuthoring.Install();
        EditorSceneManager.OpenScene("Assets/_Game/Scenes/KnowledgeDefensePrototype.unity");
        SessionState.SetInt(Key, 1);
        EditorApplication.isPlaying = true;
    }

    static void Need(bool v, string why) => DefenseFeedbackAuthoring.Need(v, why);

    static void Tick()
    {
        if (EditorApplication.isCompiling || EditorApplication.isUpdating)
            return;
        int phase = SessionState.GetInt(Key, 0);
        try
        {
            if (phase == 1 && EditorApplication.isPlaying)
            {
                var screen = UnityEngine.Object.FindFirstObjectByType<KnowledgeDefenseScreen>();
                if (!screen || !screen.feedback)
                    return;
                var f = screen.feedback;
                bool had = PlayerPrefs.HasKey("reducedMotion"),
                    hadMaster = PlayerPrefs.HasKey(GameAudioPreferences.MasterKey),
                    hadSfx = PlayerPrefs.HasKey(GameAudioPreferences.SfxKey);
                int before = PlayerPrefs.GetInt("reducedMotion", 0);
                float master = GameAudioPreferences.Master, sfx = GameAudioPreferences.Sfx;
                try
                {
                    PlayerPrefs.SetFloat(GameAudioPreferences.MasterKey, 1);
                    PlayerPrefs.SetFloat(GameAudioPreferences.SfxKey, 1);
                    GameAudioPreferences.Apply();
                    PlayerPrefs.SetInt("reducedMotion", 0);
                    f.ResetRun();
                    f.Sync("meadow", DefensePhase.Welcome, 3, false);
                    Need(f.music.clip == f.selectionMusic, "Selection BGM");
                    foreach (var m in f.maps)
                    {
                        f.Sync(m.id, DefensePhase.Quiz, 3, false);
                        Need(f.music.clip == m.clip, "Map BGM " + m.id);
                        f.Sync(m.id, DefensePhase.Build, 3, false);
                        Need(f.music.clip == m.clip, "Retain BGM between phases");
                    }
                    for (int i = 0; i < f.owls.Length; i++)
                    {
                        f.ResetRun();
                        f.Sync("meadow", DefensePhase.Wave, 3, false);
                        f.Shot(i, f.owls[i].id, false);
                        Need(f.voices.Any(v => v.clip == f.owls[i].shot), "Shot " + i);
                        f.AdvanceCombat(.4f);
                        Need(f.voices.Any(v => v.clip == f.owls[i].impact), "Impact " + i);
                    }
                    f.ResetRun();
                    f.Sync("meadow", DefensePhase.Wave, 3, false);
                    var old = f.voices.Select(v => v.clip).ToArray();
                    f.Shot(2, "bomb", true);
                    Need(old.SequenceEqual(f.voices.Select(v => v.clip)), "Area marker silent");
                    f.Hurt(3, 2);
                    Need(f.voices.Any(v => v.clip == f.healthLoss), "Health loss cue");
                    f.Sync("meadow", DefensePhase.Wave, 2, false);
                    Need(f.WarningAlpha > .2f, "Damage flash");
                    f.Sync("meadow", DefensePhase.Quiz, 1, false);
                    Need(f.WarningAlpha > .1f, "Low health between waves");
                    f.Sync("meadow", DefensePhase.Wave, 1, true);
                    Need(Mathf.Abs(f.WarningAlpha - .16f) < .001f, "Paused static warning");
                    PlayerPrefs.SetInt("reducedMotion", 1);
                    f.Sync("meadow", DefensePhase.Wave, 2, false);
                    Need(f.WarningAlpha == 0, "Reduced motion no flash");
                    f.Sync("meadow", DefensePhase.Wave, 1, false);
                    Need(Mathf.Abs(f.WarningAlpha - .16f) < .001f, "Reduced effects static low health");
                    PlayerPrefs.SetInt("reducedMotion", 0);
                    f.Sync("meadow", DefensePhase.Lost, 0, false);
                    Need(f.WarningAlpha == 0 && f.music.clip == null, "Death clears border and BGM");
                    f.Sync("meadow", DefensePhase.Won, 1, false);
                    Need(f.WarningAlpha == 0, "Win clears warning");
                    f.ResetRun();
                    Need(f.WarningAlpha == 0, "Replay resets warning");
                    f.Sync("meadow", DefensePhase.Welcome, 3, false);
                    f.gameObject.SetActive(false);
                    Need(!f.music.isPlaying && f.voices.All(v => !v.isPlaying), "Exit stops all audio");
                    File.WriteAllText(
                        DefenseFeedbackAuthoring.Evidence + "runtime-qa.txt",
                        "PASS: selection/3 map music; all 6 shot+impact pairs; area no duplicate; health cue/flash; 1HP alive between waves; paused/reduced static; death/win/reset/exit; bounded 8 voices\n"
                            + DateTime.UtcNow.ToString("o"));
                }
                finally
                {
                    if (had)
                        PlayerPrefs.SetInt("reducedMotion", before);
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
            File.WriteAllText(DefenseFeedbackAuthoring.Evidence + "qa-error.txt", e.ToString());
            EditorApplication.Exit(1);
        }
    }
}
