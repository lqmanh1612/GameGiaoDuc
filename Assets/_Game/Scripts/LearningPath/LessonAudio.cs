using System.Collections.Generic;
using UnityEngine;

namespace GameGiaoDuc.Learning
{
    // Presentation only: authored source/clips, no score or progression changes.
    public sealed class LessonAudio : MonoBehaviour
    {
        public AudioSource source;
        public AudioClip correct, incorrect, streak, halfway, complete;
        [Range(0, 1)] public float volume = .5f;
        private readonly HashSet<string> played = new HashSet<string>();
        private string session;

        public void Begin(string id)
        {
            if (id == session)
                return;
            session = id;
            played.Clear();
            Silence();
        }

        public void Silence()
        {
            if (source)
                source.Stop();
        }

        public bool Feedback(string item, bool right) => Play("answer:" + item, right ? correct : incorrect);

        public bool Milestone(LessonMilestone value) => value != LessonMilestone.None && Play("milestone:" + value,
                    (value & LessonMilestone.Halfway) != 0 ? halfway : streak);

        public bool Completed(string id) => Play("complete:" + id, complete);

        private bool Play(string key, AudioClip clip)
        {
            if (!source || !clip || !isActiveAndEnabled || !played.Add(key))
                return false;
            if (GameAudioPreferences.Master <= 0 || GameAudioPreferences.Sfx <= 0)
                return false;
            source.volume = GameAudioPreferences.Sfx;
            source.Stop(); // A fast Continue never stacks answer and milestone sounds.
            source.PlayOneShot(clip, volume);
            return true;
        }

        private void OnDisable() => Silence();

        private void Update()
        {
            if (source)
                source.volume = GameAudioPreferences.Sfx;
        }
    }
}
