using TMPro;
using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.InputSystem;
using UnityEngine.UI;

namespace GameGiaoDuc.Learning
{
    [DefaultExecutionOrder(-10000)]
    public sealed class GameSettingsPanel : MonoBehaviour
    {
        public static GameSettingsPanel Instance { get; private set; }

        public static bool IsOpen => Instance && Instance.dialog && Instance.dialog.activeSelf;

        public GameObject dialog, brawlShortcut;
        public Slider master, music, sfx;
        public TextMeshProUGUI masterValue, musicValue, sfxValue, motionLabel, muteLabel;
        public Button done, motion, mute, shortcut;
        public GameObject brawlRoot;
        GameObject previousSelection;
        float saveAt = -1;

        void Awake()
        {
            Instance = this;
            GameAudioPreferences.Initialize();
            dialog.SetActive(false);
            master.onValueChanged.AddListener(SetMaster);
            music.onValueChanged.AddListener(SetMusic);
            sfx.onValueChanged.AddListener(SetSfx);
            done.onClick.AddListener(Close);
            motion.onClick.AddListener(ToggleMotion);
            mute.onClick.AddListener(ToggleMute);
            shortcut.onClick.AddListener(Open);
            Refresh();
        }

        void SetMaster(float value)
        {
            Set(GameAudioPreferences.MasterKey, value);
            if (value > 0)
                PlayerPrefs.SetFloat("audio.lastMaster", value);
        }

        void SetMusic(float value) => Set(GameAudioPreferences.MusicKey, value);

        void SetSfx(float value) => Set(GameAudioPreferences.SfxKey, value);

        void Set(string key, float value)
        {
            PlayerPrefs.SetFloat(key, Mathf.Clamp01(value));
            GameAudioPreferences.Apply();
            saveAt = Time.unscaledTime + .25f;
            Refresh();
            Debug.Log("GAME_AUDIO " + key + "=" + Mathf.RoundToInt(value * 100));
        }

        void ToggleMute()
        {
            float previous = GameAudioPreferences.Master;
            if (previous > 0)
            {
                PlayerPrefs.SetFloat("audio.lastMaster", previous);
                SetMaster(0);
            }
            else
                SetMaster(Mathf.Clamp(PlayerPrefs.GetFloat("audio.lastMaster", 1), .01f, 1));
        }

        void ToggleMotion()
        {
            PlayerPrefs.SetInt("reducedMotion", PlayerPrefs.GetInt("reducedMotion", 0) == 0 ? 1 : 0);
            PlayerPrefs.Save();
            Refresh();
        }

        public void Open()
        {
            previousSelection = EventSystem.current ? EventSystem.current.currentSelectedGameObject : null;
            dialog.SetActive(true);
            Refresh();
            if (EventSystem.current)
                EventSystem.current.SetSelectedGameObject(master.gameObject);
        }

        public void Close()
        {
            dialog.SetActive(false);
            PlayerPrefs.Save();
            saveAt = -1;
            if (EventSystem.current)
                EventSystem.current.SetSelectedGameObject(
                    previousSelection && previousSelection.activeInHierarchy ? previousSelection : null);
        }

        void Refresh()
        {
            master.SetValueWithoutNotify(GameAudioPreferences.Master);
            music.SetValueWithoutNotify(GameAudioPreferences.Music);
            sfx.SetValueWithoutNotify(GameAudioPreferences.Sfx);
            masterValue.text = Mathf.RoundToInt(master.value * 100) + "%";
            musicValue.text = Mathf.RoundToInt(music.value * 100) + "%";
            sfxValue.text = Mathf.RoundToInt(sfx.value * 100) + "%";
            motionLabel.text = "Chuyển động: " + (PlayerPrefs.GetInt("reducedMotion", 0) == 0 ? "bật" : "tắt");
            muteLabel.text = GameAudioPreferences.Master > 0 ? "Tắt tiếng" : "Bật tiếng";
        }

        void Update()
        {
            if (brawlShortcut)
                brawlShortcut.SetActive(brawlRoot && brawlRoot.activeInHierarchy && !IsOpen);
            if (IsOpen && Keyboard.current != null && Keyboard.current.escapeKey.wasPressedThisFrame)
                Close();
            if (saveAt >= 0 && Time.unscaledTime >= saveAt)
            {
                PlayerPrefs.Save();
                saveAt = -1;
            }
        }

        void OnApplicationPause(bool pause)
        {
            if (pause)
                PlayerPrefs.Save();
        }

        void OnDestroy()
        {
            if (Instance == this)
                Instance = null;
            PlayerPrefs.Save();
        }
    }
}
