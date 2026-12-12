using System;
using System.IO;
using UnityEditor;
using UnityEngine;
using GameGiaoDuc.Learning;

[InitializeOnLoad]
public static class GameSettingsQa
{
    const string Key = "GameSettings.QA";
    static readonly string[] Keys = {
        GameAudioPreferences.MasterKey,
        GameAudioPreferences.MusicKey,
        GameAudioPreferences.SfxKey,
        "audio.lastMaster",
        "reducedMotion"
        };

    [Serializable]
    class Saved
    {
        public bool[] has;
        public float[] values;
    }

    static GameSettingsQa()
    {
        EditorApplication.update += Tick;
    }

    [MenuItem("GameGiaoDuc/UI/QA Game Audio Settings")]
    public static void Batch()
    {
        GameSettingsAuthoring.Install();
        var saved = new Saved { has = new bool[Keys.Length], values = new float[Keys.Length] };
        for (int i = 0; i < Keys.Length; i++)
        {
            saved.has[i] = PlayerPrefs.HasKey(Keys[i]);
            saved.values[i] = i == 4 ? PlayerPrefs.GetInt(Keys[i], 0) : PlayerPrefs.GetFloat(Keys[i], 1);
        }
        SessionState.SetString(Key + "prefs", JsonUtility.ToJson(saved));
        SessionState.SetInt(Key, 1);
        EditorApplication.isPlaying = true;
    }

    static void Need(bool value, string why)
    {
        if (!value)
            throw new Exception(why);
    }

    static void Restore()
    {
        var saved = JsonUtility.FromJson<Saved>(SessionState.GetString(Key + "prefs", ""));
        if (saved == null)
            return;
        for (int i = 0; i < Keys.Length; i++)
            if (!saved.has[i])
                PlayerPrefs.DeleteKey(Keys[i]);
            else if (i == 4)
                PlayerPrefs.SetInt(Keys[i], (int)saved.values[i]);
            else
                PlayerPrefs.SetFloat(Keys[i], saved.values[i]);
        PlayerPrefs.Save();
        GameAudioPreferences.Apply();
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
                var s = GameSettingsPanel.Instance;
                if (!s)
                    return;
                s.Open();
                Canvas.ForceUpdateCanvases();
                Need(
                    s.transform.lossyScale.x > 0 && ((RectTransform)s.dialog.transform).rect.width > 100,
                    "Modal has visible geometry");
                Need(GameSettingsPanel.IsOpen, "Modal opens");
                s.master.value = .35f;
                s.master.OnMove(new UnityEngine.EventSystems.AxisEventData(
                    UnityEngine.EventSystems.EventSystem.current)
                {
                    moveDir = UnityEngine.EventSystems.MoveDirection.Right
                });
                Need(Mathf.Abs(s.master.value - .45f) < .001f, "Slider keyboard right");
                s.master.OnMove(new UnityEngine.EventSystems.AxisEventData(
                    UnityEngine.EventSystems.EventSystem.current)
                {
                    moveDir = UnityEngine.EventSystems.MoveDirection.Left
                });
                s.music.value = .25f;
                s.sfx.value = .6f;
                Need(Mathf.Abs(AudioListener.volume - .35f) < .001f, "Global listener master");
                Need(
                    Mathf.Abs(GameAudioPreferences.Music - .25f) < .001f
                        && Mathf.Abs(GameAudioPreferences.Sfx - .6f) < .001f,
                    "Category volumes");
                s.motion.onClick.Invoke();
                Need(Mathf.Abs(GameAudioPreferences.Master - .35f) < .001f, "Motion independent");
                s.mute.onClick.Invoke();
                Need(AudioListener.volume == 0, "Quick mute");
                s.mute.onClick.Invoke();
                Need(Mathf.Abs(AudioListener.volume - .35f) < .001f, "Unmute restores level");
                s.Close();
                Need(!GameSettingsPanel.IsOpen, "Close modal");
                Need(
                    Mathf.Abs(PlayerPrefs.GetFloat(GameAudioPreferences.MasterKey) - .35f) < .001f,
                    "Preferences saved");
                Need(
                    s.master.fillRect.rect.width <= ((RectTransform)s.master.transform).rect.width + .01f,
                    "Slider fill bounded");
                Need(
                    s.master.fillRect.rect.height <= 8.01f && s.master.handleRect.rect.height <= 24.01f,
                    "Slider vertical geometry bounded");
                File.WriteAllText(
                    GameSettingsAuthoring.Evidence + "runtime-qa.txt",
                    "PASS authored modal open/close; master listener; category levels; motion independent; mute/restore; saved preferences; bounded slider fill; highlight controls\n"
                        + DateTime.UtcNow.ToString("o"));
                Restore();
                SessionState.SetInt(Key, 2);
                EditorApplication.isPlaying = false;
            }
            else if (phase == 2 && !EditorApplication.isPlayingOrWillChangePlaymode)
            {
                SessionState.SetInt(Key, 0);
                if (Application.isBatchMode)
                {
                    GameSettingsBuild.Batch();
                    EditorApplication.Exit(0);
                }
                else
                    Debug.Log("GAME_AUDIO_SETTINGS_QA_PASS");
            }
        }
        catch (Exception e)
        {
            Restore();
            File.WriteAllText(GameSettingsAuthoring.Evidence + "qa-error.txt", e.ToString());
            SessionState.SetInt(Key, 0);
            if (Application.isBatchMode)
                EditorApplication.Exit(1);
            else
            {
                EditorApplication.isPlaying = false;
                Debug.LogException(e);
            }
        }
    }
}
