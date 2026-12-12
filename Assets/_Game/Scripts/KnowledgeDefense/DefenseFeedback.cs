using System;
using UnityEngine;
using UnityEngine.UI;
using TMPro;
using GameGiaoDuc.Learning;

namespace GameGiaoDuc.KnowledgeDefense
{
    // Presentation only. IDs bind sounds to content; no combat/scoring state is changed.
    public sealed class DefenseFeedback : MonoBehaviour
    {
        [Serializable]
        public sealed class MapMusic
        {
            public string id;
            public AudioClip clip;
        }

        [Serializable]
        public sealed class OwlSound
        {
            public string id;
            public AudioClip shot, impact;
        }

        public AudioSource music;
        public AudioSource[] voices;
        public AudioClip selectionMusic, healthLoss;
        public MapMusic[] maps;
        public OwlSound[] owls;
        public CanvasGroup warning;
        public Button effectsToggle;
        public TextMeshProUGUI effectsLabel;
        [Range(0, 1)] public float musicVolume = .18f, sfxVolume = .38f;
        [Range(.8f, 4)] public float pulsePeriod = 1.8f;
        readonly float[] shotAfter = new float[16], impactAfter = new float[16];
        readonly int[] pendingType = new int[64];
        readonly float[] pendingDelay = new float[64];
        int pendingCount;
        float hurtAge = 10;
        bool stopped = true, paused;
        AudioClip wanted;

        public float WarningAlpha => warning ? warning.alpha : 0;

        bool Muted => GameAudioPreferences.Master <= 0 || GameAudioPreferences.Sfx <= 0;

        bool Reduced => PlayerPrefs.GetInt("reducedMotion", 0) != 0;

        void Awake()
        {
            if (effectsToggle)
                effectsToggle.onClick.AddListener(ToggleEffects);
        }

        void ToggleEffects()
        {
            if (GameSettingsPanel.Instance)
                GameSettingsPanel.Instance.Open();
        }

        void OnDestroy()
        {
            if (effectsToggle)
                effectsToggle.onClick.RemoveListener(ToggleEffects);
        }

        public void ResetRun()
        {
            StopAll();
            Array.Clear(shotAfter, 0, shotAfter.Length);
            Array.Clear(impactAfter, 0, impactAfter.Length);
            hurtAge = 10;
        }

        public void Sync(string map, DefensePhase phase, int health, bool pause)
        {
            bool ended = phase == DefensePhase.Won || phase == DefensePhase.Lost;
            stopped = ended;
            paused = pause;
            wanted = phase == DefensePhase.Welcome ? selectionMusic : null;
            if (!ended && phase != DefensePhase.Welcome && maps != null)
                foreach (var m in maps)
                    if (m.id == map)
                    {
                        wanted = m.clip;
                        break;
                    }
            if (ended)
                wanted = null;
            if (music)
            {
                if (music.clip != wanted)
                {
                    music.Stop();
                    music.clip = wanted;
                    Debug.Log("KD_BGM " + (wanted ? wanted.name : "stopped"));
                }
                music.volume = musicVolume * GameAudioPreferences.Music;
                if (pause)
                {
                    music.Pause();
                    SilenceVoices();
                    pendingCount = 0;
                }
                else if (ended)
                {
                    music.Stop();
                    pendingCount = 0;
                }
                else if (wanted && !music.isPlaying)
                {
                    music.UnPause();
                    if (!music.isPlaying)
                        music.Play();
                }
            }
            bool live = health > 0 && phase != DefensePhase.Welcome && !ended;
            float alpha = 0;
            if (live)
            {
                if (health <= 1)
                    alpha = Reduced || pause
                        ? .16f
                        : .12f + .10f * (.5f + .5f * Mathf.Sin(Time.unscaledTime * 2 * Mathf.PI / pulsePeriod));
                if (!Reduced && !pause)
                    alpha = Mathf.Max(alpha, .32f * Mathf.Clamp01(1 - hurtAge / .55f));
            }
            if (warning)
                warning.alpha = alpha;
            if (effectsLabel)
                effectsLabel.text = "Cài đặt";
        }

        public void Hurt(int previous, int current)
        {
            if (current >= previous)
                return;
            hurtAge = 0;
            Play(healthLoss, true);
            Debug.Log("KD_HEALTH_LOSS " + previous + "->" + current);
        }

        public void Shot(int type, string id, bool area)
        {
            if (area || stopped || paused || Muted || type < 0 || type >= shotAfter.Length)
                return;
            int index = Find(id);
            if (index < 0)
                return;
            if (Time.unscaledTime >= shotAfter[type])
            {
                shotAfter[type] = Time.unscaledTime + .10f;
                Play(owls[index].shot);
            }
            // Match the existing visual arrival: lightning is instant, others 65% of .44s.
            if (pendingCount < pendingType.Length)
            {
                pendingType[pendingCount] = index;
                pendingDelay[pendingCount++] = type == 3 ? 0 : .44f * .65f;
            }
        }

        int Find(string id)
        {
            if (owls != null)
                for (int i = 0; i < owls.Length; i++)
                    if (owls[i].id == id)
                        return i;
            return -1;
        }

        public void AdvanceCombat(float dt)
        {
            for (int i = pendingCount - 1; i >= 0; i--)
            {
                pendingDelay[i] -= dt;
                if (pendingDelay[i] > 0)
                    continue;
                int type = pendingType[i];
                if (type < impactAfter.Length && Time.unscaledTime >= impactAfter[type])
                {
                    impactAfter[type] = Time.unscaledTime + .10f;
                    Play(owls[type].impact);
                }
                pendingType[i] = pendingType[--pendingCount];
                pendingDelay[i] = pendingDelay[pendingCount];
            }
        }

        bool Play(AudioClip clip, bool priority = false)
        {
            if (!clip || Muted || paused || voices == null || voices.Length == 0)
                return false;
            AudioSource free = null;
            foreach (var voice in voices)
                if (voice && !voice.isPlaying)
                {
                    free = voice;
                    break;
                }
            if (!free && priority)
                free = voices[0];
            if (!free)
                return false;
            free.Stop();
            free.clip = clip;
            free.volume = sfxVolume * GameAudioPreferences.Sfx;
            free.Play();
            return true;
        }

        void Update()
        {
            hurtAge += Time.unscaledDeltaTime;
            if (voices != null)
                foreach (var v in voices)
                    if (v)
                        v.volume = sfxVolume * GameAudioPreferences.Sfx;
        }

        void SilenceVoices()
        {
            if (voices != null)
                foreach (var v in voices)
                    if (v)
                        v.Stop();
        }

        public void StopAll()
        {
            if (music)
                music.Stop();
            SilenceVoices();
            pendingCount = 0;
            if (warning)
                warning.alpha = 0;
        }

        void OnDisable()
        {
            StopAll();
        }
    }
}
