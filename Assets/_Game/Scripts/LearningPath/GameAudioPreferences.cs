using UnityEngine;

namespace GameGiaoDuc.Learning
{
    public static class GameAudioPreferences
    {
        public const string MasterKey = "audio.master", MusicKey = "audio.music", SfxKey = "audio.sfx";

        public static float Master => Mathf.Clamp01(PlayerPrefs.GetFloat(MasterKey, 1));

        public static float Music => Mathf.Clamp01(PlayerPrefs.GetFloat(MusicKey, 1));

        public static float Sfx => Mathf.Clamp01(PlayerPrefs.GetFloat(SfxKey, 1));

        public static void Initialize()
        {
            if (!PlayerPrefs.HasKey(MasterKey))
            {
                PlayerPrefs.SetFloat(MasterKey, PlayerPrefs.GetInt("reducedMotion", 0) == 0 ? 1 : 0);
                PlayerPrefs.Save();
            }
            Apply();
        }

        public static void Apply()
        {
            AudioListener.volume = Master;
        }
    }
}
